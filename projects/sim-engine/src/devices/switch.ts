import { Mac, isMulticastMac } from '../addressing/mac';
import { SimError } from '../errors';
import { DeviceContext, NetworkDevice } from '../network';
import { EthernetFrame } from '../packets';
import { TimeMs } from '../scheduler';

export interface SwitchOptions {
  /** Number of access ports, named Fa0/1 .. Fa0/n. Default 8. */
  readonly ports?: number;
  /** Maximum MAC table entries. When full, new MACs are not learned and their frames flood. */
  readonly camCapacity?: number;
  /** Entries unused for this long are forgotten (Cisco default: 300 s). */
  readonly camAgingMs?: number;
}

export interface CamEntry {
  readonly mac: Mac;
  readonly port: string;
  readonly learnedAt: TimeMs;
}

export type ViolationMode = 'shutdown' | 'restrict' | 'protect';
export type SecureMacKind = 'static' | 'sticky' | 'dynamic';

/** Cisco port security on one access port. */
export interface PortSecurity {
  readonly port: string;
  readonly enabled: boolean;
  readonly maximum: number;
  readonly sticky: boolean;
  readonly violation: ViolationMode;
  readonly secureMacs: readonly { readonly mac: Mac; readonly kind: SecureMacKind }[];
  readonly violations: number;
  readonly lastViolator: Mac | null;
}

interface MutablePortSecurity {
  enabled: boolean;
  maximum: number;
  sticky: boolean;
  violation: ViolationMode;
  secure: Map<Mac, SecureMacKind>;
  violations: number;
  lastViolator: Mac | null;
}

export const DEFAULT_SWITCH_PORTS = 8;
export const DEFAULT_CAM_CAPACITY = 1024;
export const DEFAULT_CAM_AGING_MS = 300_000;

/**
 * Transparent learning bridge (single VLAN for now):
 * learn the source MAC on the ingress port, forward known unicast to its port,
 * flood broadcast, multicast and unknown unicast to every other port.
 */
export class Switch implements NetworkDevice {
  readonly kind = 'switch';
  readonly ports: readonly string[];
  private readonly cam = new Map<Mac, CamEntry>();
  private readonly camCapacity: number;
  private readonly camAgingMs: number;
  private readonly security = new Map<string, MutablePortSecurity>();
  private readonly errDisabled = new Set<string>();

  constructor(
    readonly id: string,
    readonly name: string,
    private readonly ctx: DeviceContext,
    options: SwitchOptions = {},
  ) {
    const portCount = options.ports ?? DEFAULT_SWITCH_PORTS;
    if (!Number.isInteger(portCount) || portCount < 1 || portCount > 48) {
      throw new SimError('invalid-argument', `A switch needs 1-48 ports, got ${portCount}`);
    }
    this.camCapacity = options.camCapacity ?? DEFAULT_CAM_CAPACITY;
    if (!Number.isInteger(this.camCapacity) || this.camCapacity < 1) {
      throw new SimError('invalid-argument', 'MAC table capacity must be a positive integer');
    }
    this.camAgingMs = options.camAgingMs ?? DEFAULT_CAM_AGING_MS;
    if (!(this.camAgingMs > 0)) {
      throw new SimError('invalid-argument', 'MAC table aging time must be positive');
    }
    this.ports = Array.from({ length: portCount }, (_, i) => `Fa0/${i + 1}`);
  }

  receive(port: string, frame: EthernetFrame): void {
    if (this.errDisabled.has(port)) return;
    if (!this.admit(port, frame.src)) return;
    this.learn(frame.src, port);
    if (isMulticastMac(frame.dst)) {
      this.flood(port, frame);
      return;
    }
    const entry = this.lookup(frame.dst);
    if (!entry) {
      this.flood(port, frame);
    } else if (entry.port !== port && !this.errDisabled.has(entry.port)) {
      this.ctx.transmit(entry.port, frame);
    }
    // else: destination is on the ingress port — filter (drop) the frame.
  }

  /** Port-security state of a port (defaults when never configured). */
  portSecurity(port: string): PortSecurity {
    this.checkPort(port);
    const s = this.security.get(port);
    return {
      port,
      enabled: s?.enabled ?? false,
      maximum: s?.maximum ?? 1,
      sticky: s?.sticky ?? false,
      violation: s?.violation ?? 'shutdown',
      secureMacs: s ? [...s.secure].map(([mac, kind]) => ({ mac, kind })) : [],
      violations: s?.violations ?? 0,
      lastViolator: s?.lastViolator ?? null,
    };
  }

  /** Changes port-security settings; `secureMac` adds a static (or sticky) address. */
  configurePortSecurity(
    port: string,
    change: {
      readonly enabled?: boolean;
      readonly maximum?: number;
      readonly sticky?: boolean;
      readonly violation?: ViolationMode;
      readonly secureMac?: Mac;
    },
  ): void {
    this.checkPort(port);
    const s: MutablePortSecurity = this.security.get(port) ?? {
      enabled: false,
      maximum: 1,
      sticky: false,
      violation: 'shutdown',
      secure: new Map<Mac, SecureMacKind>(),
      violations: 0,
      lastViolator: null,
    };
    if (change.maximum !== undefined) {
      if (!Number.isInteger(change.maximum) || change.maximum < 1 || change.maximum > 64) {
        throw new SimError('invalid-argument', 'Maximum secure addresses must be 1-64');
      }
      s.maximum = change.maximum;
    }
    if (change.violation !== undefined) s.violation = change.violation;
    if (change.sticky !== undefined) {
      s.sticky = change.sticky;
      for (const [mac, kind] of s.secure) {
        if (change.sticky && kind === 'dynamic') s.secure.set(mac, 'sticky');
        if (!change.sticky && kind === 'sticky') s.secure.delete(mac);
      }
    }
    if (change.secureMac !== undefined) {
      if (!s.secure.has(change.secureMac) && s.secure.size >= s.maximum) {
        throw new SimError(
          'invalid-argument',
          'Total secure mac-addresses on interface has reached maximum limit.',
        );
      }
      s.secure.set(change.secureMac, s.sticky ? 'sticky' : 'static');
    }
    if (change.enabled !== undefined) {
      s.enabled = change.enabled;
      if (!change.enabled) {
        for (const [mac, kind] of s.secure) if (kind === 'dynamic') s.secure.delete(mac);
      }
    }
    this.security.set(port, s);
  }

  /** A port shut down by a port-security violation. */
  isErrDisabled(port: string): boolean {
    return this.errDisabled.has(port);
  }

  /** `shutdown` / `no shutdown` recovers an err-disabled port and forgets dynamic addresses. */
  recoverPort(port: string): void {
    if (!this.errDisabled.delete(port)) return;
    const s = this.security.get(port);
    if (s) {
      for (const [mac, kind] of s.secure) if (kind === 'dynamic') s.secure.delete(mac);
    }
  }

  /** Port security: may a frame from `mac` enter `port`? */
  private admit(port: string, mac: Mac): boolean {
    const s = this.security.get(port);
    if (!s?.enabled || s.secure.has(mac)) return true;
    if (s.secure.size < s.maximum) {
      s.secure.set(mac, s.sticky ? 'sticky' : 'dynamic');
      return true;
    }
    if (s.violation !== 'protect') {
      s.violations++;
      s.lastViolator = mac;
    }
    if (s.violation === 'shutdown') {
      this.errDisabled.add(port);
      for (const [key, entry] of this.cam) {
        if (entry.port === port) this.cam.delete(key);
      }
    }
    return false;
  }

  private checkPort(port: string): void {
    if (!this.ports.includes(port)) {
      throw new SimError('unknown-port', `${this.name} has no port "${port}"`);
    }
  }

  /** Current (non-aged) entries, ordered by port then MAC, like `show mac address-table`. */
  macTable(): readonly CamEntry[] {
    this.purgeAged();
    return [...this.cam.values()].sort(
      (x, y) =>
        this.ports.indexOf(x.port) - this.ports.indexOf(y.port) || x.mac.localeCompare(y.mac),
    );
  }

  clearMacTable(): void {
    this.cam.clear();
  }

  private lookup(mac: Mac): CamEntry | undefined {
    const entry = this.cam.get(mac);
    if (entry && this.ctx.now() - entry.learnedAt > this.camAgingMs) {
      this.cam.delete(mac);
      return undefined;
    }
    return entry;
  }

  private learn(mac: Mac, port: string): void {
    if (isMulticastMac(mac)) return; // a source address is never a group address
    if (!this.lookup(mac) && this.cam.size >= this.camCapacity) {
      this.purgeAged();
      if (this.cam.size >= this.camCapacity) return; // table full: cannot learn, will flood
    }
    // Refresh, learn, or move (the MAC now appears on a different port).
    this.cam.set(mac, { mac, port, learnedAt: this.ctx.now() });
  }

  private purgeAged(): void {
    const now = this.ctx.now();
    for (const [mac, entry] of this.cam) {
      if (now - entry.learnedAt > this.camAgingMs) this.cam.delete(mac);
    }
  }

  private flood(ingress: string, frame: EthernetFrame): void {
    for (const port of this.ports) {
      if (port !== ingress && !this.errDisabled.has(port)) this.ctx.transmit(port, frame);
    }
  }
}
