import { SimError } from './errors';
import { EthernetFrame } from './packets';
import { Scheduler, TimeMs } from './scheduler';

export type DeviceKind = 'host' | 'switch' | 'router';

export interface PortRef {
  readonly deviceId: string;
  readonly port: string;
}

export interface Link {
  readonly id: string;
  readonly a: PortRef;
  readonly b: PortRef;
  readonly latencyMs: number;
  readonly up: boolean;
}

/** A frame seen on a link, as a network tap would record it. */
export interface CapturedFrame {
  readonly seq: number;
  readonly time: TimeMs;
  readonly linkId: string;
  readonly from: PortRef;
  readonly to: PortRef;
  readonly frame: EthernetFrame;
}

/** What a device may do to the outside world. Injected so devices stay unit-testable. */
export interface DeviceContext {
  now(): TimeMs;
  schedule(delayMs: number, action: () => void): void;
  /** Sends a frame out of one of this device's ports. Lost silently if nothing is plugged in. */
  transmit(port: string, frame: EthernetFrame): void;
}

export interface NetworkDevice {
  readonly id: string;
  readonly name: string;
  readonly kind: DeviceKind;
  readonly ports: readonly string[];
  receive(port: string, frame: EthernetFrame): void;
}

export type PortStatus = 'connected' | 'notconnect' | 'disabled';

export const DEFAULT_LINK_LATENCY_MS = 1;
export const DEFAULT_CAPTURE_LIMIT = 5_000;

interface MutableLink {
  readonly id: string;
  readonly a: PortRef;
  readonly b: PortRef;
  readonly latencyMs: number;
  up: boolean;
}

export function formatPortRef(ref: PortRef): string {
  return `${ref.deviceId}:${ref.port}`;
}

export function parsePortRef(text: string): PortRef {
  const index = text.indexOf(':');
  const deviceId = text.slice(0, index).trim();
  const port = text.slice(index + 1).trim();
  if (index <= 0 || deviceId === '' || port === '') {
    throw new SimError('invalid-scenario', `"${text}" is not a port reference like "pc1:eth0"`);
  }
  return { deviceId, port };
}

/** Physical layer: which port is cabled to which, and delivery of frames across links. */
export class Network {
  private readonly devices = new Map<string, NetworkDevice>();
  private readonly links = new Map<string, MutableLink>();
  private readonly linkByPort = new Map<string, MutableLink>();
  /** Ports an administrator has shut down (`shutdown` in IOS). */
  private readonly disabledPorts = new Set<string>();
  private captured: CapturedFrame[] = [];
  private readonly taps = new Set<(entry: CapturedFrame) => void>();
  private captureSeq = 0;
  private linkCounter = 0;

  constructor(
    private readonly scheduler: Scheduler,
    private readonly captureLimit = DEFAULT_CAPTURE_LIMIT,
  ) {}

  addDevice(device: NetworkDevice): void {
    if (this.devices.has(device.id)) {
      throw new SimError('invalid-scenario', `A device with id "${device.id}" already exists`);
    }
    this.devices.set(device.id, device);
  }

  device(id: string): NetworkDevice {
    const device = this.devices.get(id);
    if (!device) throw new SimError('unknown-device', `No device with id "${id}"`);
    return device;
  }

  allDevices(): readonly NetworkDevice[] {
    return [...this.devices.values()];
  }

  connect(a: PortRef, b: PortRef, latencyMs = DEFAULT_LINK_LATENCY_MS): Link {
    if (!Number.isFinite(latencyMs) || latencyMs < 0) {
      throw new SimError('invalid-argument', `Link latency must be a non-negative number`);
    }
    for (const ref of [a, b]) {
      const device = this.device(ref.deviceId);
      if (!device.ports.includes(ref.port)) {
        throw new SimError('unknown-port', `${device.id} has no port "${ref.port}"`);
      }
      if (this.linkByPort.has(formatPortRef(ref))) {
        throw new SimError('port-in-use', `${formatPortRef(ref)} is already connected`);
      }
    }
    if (formatPortRef(a) === formatPortRef(b)) {
      throw new SimError('invalid-scenario', `Cannot connect ${formatPortRef(a)} to itself`);
    }
    const link: MutableLink = { id: `link-${++this.linkCounter}`, a, b, latencyMs, up: true };
    this.links.set(link.id, link);
    this.linkByPort.set(formatPortRef(a), link);
    this.linkByPort.set(formatPortRef(b), link);
    return link;
  }

  allLinks(): readonly Link[] {
    return [...this.links.values()];
  }

  /** Simulates unplugging (or re-plugging) a cable. */
  setLinkUp(linkId: string, up: boolean): void {
    const link = this.links.get(linkId);
    if (!link) throw new SimError('invalid-argument', `No link with id "${linkId}"`);
    link.up = up;
  }

  linkAt(ref: PortRef): Link | undefined {
    return this.linkByPort.get(formatPortRef(ref));
  }

  /**
   * `disabled` when an administrator shut the port, `notconnect` when no working cable reaches
   * an enabled port on the far side, otherwise `connected`.
   */
  portStatus(ref: PortRef): PortStatus {
    if (!this.isPortEnabled(ref)) return 'disabled';
    const link = this.linkByPort.get(formatPortRef(ref));
    if (!link) return 'notconnect';
    return this.isLinkActive(link.id) ? 'connected' : 'notconnect';
  }

  /** Administratively enables or disables a port, like `no shutdown` / `shutdown`. */
  setPortEnabled(ref: PortRef, enabled: boolean): void {
    const device = this.device(ref.deviceId);
    if (!device.ports.includes(ref.port)) {
      throw new SimError('unknown-port', `${device.id} has no port "${ref.port}"`);
    }
    if (enabled) this.disabledPorts.delete(formatPortRef(ref));
    else this.disabledPorts.add(formatPortRef(ref));
  }

  isPortEnabled(ref: PortRef): boolean {
    return !this.disabledPorts.has(formatPortRef(ref));
  }

  /** A link carries frames only when the cable is up and both ends are enabled. */
  isLinkActive(linkId: string): boolean {
    const link = this.links.get(linkId);
    return (
      link !== undefined && link.up && this.isPortEnabled(link.a) && this.isPortEnabled(link.b)
    );
  }

  /** Puts a frame on the wire. Returns false when the frame is lost (no cable, or cable down). */
  transmit(from: PortRef, frame: EthernetFrame): boolean {
    const link = this.linkByPort.get(formatPortRef(from));
    if (!link || !this.isLinkActive(link.id)) return false;
    const to = sameRef(link.a, from) ? link.b : link.a;
    const target = this.device(to.deviceId);
    this.record({
      seq: this.captureSeq++,
      time: this.scheduler.now,
      linkId: link.id,
      from,
      to,
      frame,
    });
    this.scheduler.schedule(link.latencyMs, () => {
      if (this.isLinkActive(link.id)) target.receive(to.port, frame);
    });
    return true;
  }

  /** The most recent frames seen on any link, oldest first (bounded by the capture limit). */
  capture(): readonly CapturedFrame[] {
    return this.captured.slice(-this.captureLimit);
  }

  /** Total frames ever transmitted, including those dropped from the bounded capture. */
  get framesTransmitted(): number {
    return this.captureSeq;
  }

  clearCapture(): void {
    this.captured = [];
  }

  /**
   * Calls `listener` for every frame put on any link, as a network tap or SPAN port would see it.
   * Used by IDS sensors and scripted attackers. Returns a function that removes the tap.
   */
  addTap(listener: (entry: CapturedFrame) => void): () => void {
    this.taps.add(listener);
    return () => this.taps.delete(listener);
  }

  private record(entry: CapturedFrame): void {
    for (const tap of this.taps) tap(entry);
    this.captured.push(entry);
    if (this.captured.length >= this.captureLimit * 2) {
      this.captured = this.captured.slice(-this.captureLimit);
    }
  }
}

function sameRef(a: PortRef, b: PortRef): boolean {
  return a.deviceId === b.deviceId && a.port === b.port;
}
