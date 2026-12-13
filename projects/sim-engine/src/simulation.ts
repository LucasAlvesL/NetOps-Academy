import { Ipv4, Ipv4Cidr } from './addressing/ipv4';
import { Mac, randomMac } from './addressing/mac';
import { Host } from './devices/host';
import { DEFAULT_ROUTER_PORTS, Router } from './devices/router';
import { Switch, SwitchOptions } from './devices/switch';
import { SimError } from './errors';
import {
  DEFAULT_LINK_LATENCY_MS,
  DeviceContext,
  Link,
  Network,
  NetworkDevice,
  PortRef,
  parsePortRef,
} from './network';
import { Rng, createRng } from './rng';
import { RunResult, Scheduler, TimeMs } from './scheduler';

export interface SimulationOptions {
  readonly seed?: number;
  readonly captureLimit?: number;
}

export interface AddHostOptions {
  readonly name?: string;
  readonly mac?: Mac;
  readonly address?: Ipv4Cidr | null;
  readonly gateway?: Ipv4 | null;
  readonly dns?: Ipv4 | null;
}

export interface AddSwitchOptions extends SwitchOptions {
  readonly name?: string;
}

export interface AddRouterOptions {
  readonly name?: string;
  /** Interfaces Gi0/0 .. Gi0/(n-1). Default 4. Like real routers, every interface starts shut down. */
  readonly ports?: number;
}

const DEVICE_ID = /^[a-z][a-z0-9-]{0,31}$/;

/** One self-contained, deterministic network: devices, cables, clock and randomness. */
export class Simulation {
  readonly scheduler = new Scheduler();
  readonly rng: Rng;
  readonly network: Network;
  private readonly usedMacs = new Set<Mac>();

  constructor(options: SimulationOptions = {}) {
    this.rng = createRng(options.seed ?? 1);
    this.network = new Network(this.scheduler, options.captureLimit);
  }

  get now(): TimeMs {
    return this.scheduler.now;
  }

  addHost(id: string, options: AddHostOptions = {}): Host {
    this.validateId(id);
    const mac = this.claimMac(options.mac);
    const host = new Host(id, options.name ?? id, this.contextFor(id), {
      mac,
      address: options.address ?? null,
      gateway: options.gateway ?? null,
      dns: options.dns ?? null,
    });
    this.network.addDevice(host);
    return host;
  }

  addSwitch(id: string, options: AddSwitchOptions = {}): Switch {
    this.validateId(id);
    const sw = new Switch(id, options.name ?? id, this.contextFor(id), options);
    this.network.addDevice(sw);
    return sw;
  }

  addRouter(id: string, options: AddRouterOptions = {}): Router {
    this.validateId(id);
    const count = options.ports ?? DEFAULT_ROUTER_PORTS;
    if (!Number.isInteger(count) || count < 1 || count > 16) {
      throw new SimError('invalid-argument', `A router needs 1-16 interfaces, got ${count}`);
    }
    const macs = Array.from({ length: count }, () => this.claimMac());
    const router = new Router(
      id,
      options.name ?? id,
      this.contextFor(id),
      macs,
      (port) => this.network.portStatus({ deviceId: id, port }) === 'connected',
    );
    this.network.addDevice(router);
    for (const port of router.ports) this.network.setPortEnabled({ deviceId: id, port }, false);
    return router;
  }

  connect(a: string | PortRef, b: string | PortRef, latencyMs = DEFAULT_LINK_LATENCY_MS): Link {
    const toRef = (ref: string | PortRef): PortRef =>
      typeof ref === 'string' ? parsePortRef(ref) : ref;
    return this.network.connect(toRef(a), toRef(b), latencyMs);
  }

  device(id: string): NetworkDevice {
    return this.network.device(id);
  }

  host(id: string): Host {
    const device = this.device(id);
    if (!(device instanceof Host)) throw new SimError('unknown-device', `"${id}" is not a host`);
    return device;
  }

  switchDevice(id: string): Switch {
    const device = this.device(id);
    if (!(device instanceof Switch))
      throw new SimError('unknown-device', `"${id}" is not a switch`);
    return device;
  }

  router(id: string): Router {
    const device = this.device(id);
    if (!(device instanceof Router)) {
      throw new SimError('unknown-device', `"${id}" is not a router`);
    }
    return device;
  }

  devices(): readonly NetworkDevice[] {
    return this.network.allDevices();
  }

  runFor(durationMs: number, maxEvents?: number): RunResult {
    return this.scheduler.runFor(durationMs, maxEvents);
  }

  runUntilIdle(maxEvents?: number): RunResult {
    return this.scheduler.runUntilIdle(maxEvents);
  }

  runUntil(condition: () => boolean, timeoutMs: number, maxEvents?: number): RunResult {
    return this.scheduler.runUntil(condition, timeoutMs, maxEvents);
  }

  private contextFor(deviceId: string): DeviceContext {
    return {
      now: () => this.scheduler.now,
      schedule: (delayMs, action) => this.scheduler.schedule(delayMs, action),
      transmit: (port, frame) => {
        this.network.transmit({ deviceId, port }, frame);
      },
    };
  }

  private validateId(id: string): void {
    if (!DEVICE_ID.test(id)) {
      throw new SimError(
        'invalid-scenario',
        `Device id "${id}" must start with a letter and use only a-z, 0-9 and "-" (max 32)`,
      );
    }
  }

  private claimMac(requested?: Mac): Mac {
    if (requested !== undefined) {
      if (this.usedMacs.has(requested)) {
        throw new SimError(
          'invalid-scenario',
          `MAC ${requested} is already used by another device`,
        );
      }
      this.usedMacs.add(requested);
      return requested;
    }
    let mac = randomMac(this.rng);
    while (this.usedMacs.has(mac)) mac = randomMac(this.rng);
    this.usedMacs.add(mac);
    return mac;
  }
}
