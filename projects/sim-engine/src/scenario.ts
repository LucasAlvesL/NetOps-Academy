import { parseCidr, parseIpv4 } from './addressing/ipv4';
import { parseMac } from './addressing/mac';
import { AttackSpec, launchAttack } from './attacks/attacks';
import { iosState } from './cli/ios';
import { CliResult } from './cli/result';
import { runRouterCommand } from './cli/router-commands';
import { runSwitchCommand } from './cli/switch-commands';
import { attachIdsSensor } from './defense/ids';
import { NetworkDevice } from './network';
import { DnsServer, httpService, tcpService } from './devices/services';
import { SimError } from './errors';
import { Simulation } from './simulation';

/**
 * Declarative lab topology. Plain JSON-friendly data so lesson content can define networks
 * without code. Addresses are written as students would type them.
 */
export interface HostSpec {
  readonly kind: 'host';
  readonly id: string;
  readonly name?: string;
  readonly mac?: string;
  /** Address with prefix, e.g. "10.0.0.10/24". Omit for an unconfigured host. */
  readonly ip?: string;
  readonly gateway?: string;
  /** DNS server address, e.g. "10.0.0.53". */
  readonly dns?: string;
  readonly services?: readonly ServiceSpec[];
  /** Makes this host an IDS sensor fed by a network tap. */
  readonly ids?: IdsSpec;
}

export interface IdsSpec {
  /** Port references ("sw1:Fa0/3") or device ids ("r1") the tap watches. Omit for every link. */
  readonly watch?: readonly string[];
  /** Snort-style rules loaded at start. */
  readonly rules?: readonly string[];
}

/** A server program on a host. */
export type ServiceSpec = ServiceState &
  (
    | {
        readonly kind: 'tcp';
        readonly port: number;
        readonly name: string;
        readonly banner?: string;
      }
    | {
        readonly kind: 'http';
        readonly port?: number;
        readonly body: string;
        readonly server?: string;
      }
    | { readonly kind: 'dns'; readonly records: Readonly<Record<string, string>> }
  );

export interface ServiceState {
  /** Installed but not running: the student starts it with `systemctl start <name>`. */
  readonly stopped?: boolean;
}

export interface SwitchSpec {
  readonly kind: 'switch';
  readonly id: string;
  readonly name?: string;
  readonly ports?: number;
  readonly camCapacity?: number;
  /** IOS configuration lines run in global config mode, e.g. port security. */
  readonly config?: readonly string[];
}

export interface RouterInterfaceSpec {
  /** Address with prefix, e.g. "10.0.1.1/24". */
  readonly ip?: string;
  /** Interfaces listed in a scenario are enabled unless this is true. */
  readonly shutdown?: boolean;
}

export interface RouterSpec {
  readonly kind: 'router';
  readonly id: string;
  readonly name?: string;
  readonly ports?: number;
  /** Keyed by interface name, e.g. "Gi0/0". Unlisted interfaces stay shut down. */
  readonly interfaces?: Readonly<Record<string, RouterInterfaceSpec>>;
  readonly routes?: readonly { readonly network: string; readonly via: string }[];
  /**
   * IOS configuration lines run in global config mode after the interfaces are set up, e.g.
   * access lists, `ip nat ...`, `ip dhcp pool ...`. Use `interface Gi0/0` lines to switch interface.
   */
  readonly config?: readonly string[];
}

/** Switch ports listed here start administratively shut down. */
export interface SwitchShutdownSpec {
  readonly shutdown?: readonly string[];
}

export type DeviceSpec = HostSpec | (SwitchSpec & SwitchShutdownSpec) | RouterSpec;

export interface LinkSpec {
  /** Port reference, e.g. "pc1:eth0" or "sw1:Fa0/1". */
  readonly a: string;
  readonly b: string;
  readonly latencyMs?: number;
}

export interface ScenarioSpec {
  readonly seed: number;
  readonly devices: readonly DeviceSpec[];
  readonly links: readonly LinkSpec[];
  /** Scripted attacks (Attack Anatomy labs), started after the network is built. */
  readonly attacks?: readonly AttackSpec[];
}

/** Builds a ready-to-run simulation. Throws SimError describing the first invalid item. */
export function buildSimulation(spec: ScenarioSpec): Simulation {
  const sim = new Simulation({ seed: spec.seed });
  for (const device of spec.devices) {
    if (device.kind === 'host') {
      const host = sim.addHost(device.id, {
        name: device.name,
        mac: device.mac === undefined ? undefined : parseMac(device.mac),
        address: device.ip === undefined ? null : parseCidr(device.ip),
        gateway: device.gateway === undefined ? null : parseIpv4(device.gateway),
        dns: device.dns === undefined ? null : parseIpv4(device.dns),
      });
      for (const service of device.services ?? []) {
        if (service.kind === 'tcp') {
          host.addTcpService(tcpService(service.port, service.name, service.banner ?? null));
        } else if (service.kind === 'http') {
          host.addTcpService(httpService(service.port ?? 80, service.body, service.server));
        } else {
          host.addUdpService(
            new DnsServer(
              Object.fromEntries(
                Object.entries(service.records).map(([name, ip]) => [name, parseIpv4(ip)]),
              ),
            ),
          );
        }
        if (service.stopped) {
          host.stopService(
            service.kind === 'tcp' ? service.name : service.kind === 'http' ? 'http' : 'domain',
          );
        }
      }
    } else if (device.kind === 'switch') {
      sim.addSwitch(device.id, {
        name: device.name,
        ports: device.ports,
        camCapacity: device.camCapacity,
      });
      for (const port of device.shutdown ?? []) {
        sim.network.setPortEnabled({ deviceId: device.id, port }, false);
      }
      if (device.config?.length) {
        const sw = sim.switchDevice(device.id);
        applyIosConfig(sw, device.id, device.config, (tokens) => runSwitchCommand(sw, sim, tokens));
      }
    } else {
      const router = sim.addRouter(device.id, { name: device.name, ports: device.ports });
      for (const [port, spec] of Object.entries(device.interfaces ?? {})) {
        if (!router.ports.includes(port)) {
          throw new SimError('unknown-port', `${device.id} has no interface "${port}"`);
        }
        if (spec.ip !== undefined) router.setAddress(port, parseCidr(spec.ip));
        sim.network.setPortEnabled({ deviceId: device.id, port }, spec.shutdown !== true);
      }
      for (const route of device.routes ?? []) {
        router.addStaticRoute({ network: parseCidr(route.network), nextHop: parseIpv4(route.via) });
      }
      if (device.config?.length) {
        applyIosConfig(router, device.id, device.config, (tokens) =>
          runRouterCommand(router, sim, tokens),
        );
      }
    }
  }
  for (const link of spec.links) {
    sim.connect(link.a, link.b, link.latencyMs);
  }
  for (const device of spec.devices) {
    if (device.kind === 'host' && device.ids) {
      attachIdsSensor(sim, device.id, device.ids.watch ?? [], device.ids.rules ?? []);
    }
  }
  for (const attack of spec.attacks ?? []) launchAttack(sim, attack);
  return sim;
}

function applyIosConfig(
  device: NetworkDevice,
  id: string,
  lines: readonly string[],
  run: (tokens: readonly string[]) => CliResult,
): void {
  const state = iosState(device);
  state.mode = 'config';
  try {
    for (const line of lines) {
      const tokens = line.trim().split(/\s+/);
      if (tokens[0] === '' || tokens[0] === '!') continue;
      const result = run(tokens);
      if (!result.ok) {
        throw new SimError(
          'invalid-argument',
          `${id} config "${line}": ${result.output.join(' ')}`,
        );
      }
    }
  } finally {
    state.mode = 'exec';
    state.iface = null;
    state.pool = null;
  }
}
