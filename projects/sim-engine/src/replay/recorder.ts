import { formatCidr, formatIpv4, networkAddress } from '../addressing/ipv4';
import { BROADCAST_MAC } from '../addressing/mac';
import { runCommand } from '../cli/cli';
import { Host } from '../devices/host';
import { Router } from '../devices/router';
import { Switch } from '../devices/switch';
import { CapturedFrame } from '../network';
import { EthernetFrame, describeFrame } from '../packets';
import { ScenarioSpec, buildSimulation } from '../scenario';
import { Simulation } from '../simulation';
import { NetworkSnapshot, networkSnapshot } from '../snapshot';

/**
 * Records a short scenario for animated replay: runs each beat's command with the real CLI and
 * captures every frame it causes, with snapshots of the watched tables as the frames land.
 * Deterministic for a given scenario seed. Output is plain JSON-safe data.
 */

export const MAX_REPLAY_BEATS = 20;
export const MAX_REPLAY_FRAMES = 500;
/** After each command, let in-flight frames land (link latency is ~1 ms). */
const SETTLE_MS = 200;

export type ReplayTableKind = 'mac' | 'arp' | 'routes';
export type ReplayProtocol = 'arp' | 'icmp' | 'tcp' | 'http' | 'udp' | 'dhcp' | 'dns';

export interface ReplayBeatInput {
  readonly device: string;
  readonly command: string;
}

export interface ReplayWatch {
  readonly device: string;
  readonly table: ReplayTableKind;
}

export interface ReplayTable {
  readonly device: string;
  readonly table: ReplayTableKind;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface ReplayFrame {
  readonly seq: number;
  readonly time: number;
  readonly linkId: string;
  /** Sending device and port, e.g. "pc1", "eth0". */
  readonly from: string;
  readonly fromPort: string;
  readonly to: string;
  readonly toPort: string;
  readonly protocol: ReplayProtocol;
  readonly broadcast: boolean;
  /** tcpdump-style one-liner. */
  readonly summary: string;
  readonly srcMac: string;
  readonly dstMac: string;
  /** Watched tables once this frame has been handled (before the next frame is sent). */
  readonly tables: readonly ReplayTable[];
}

export interface ReplayBeat {
  readonly device: string;
  readonly command: string;
  readonly ok: boolean;
  readonly output: readonly string[];
  readonly frames: readonly ReplayFrame[];
  /** Watched tables at the end of the beat. */
  readonly tables: readonly ReplayTable[];
}

export interface ScenarioRecording {
  /** The network before the first beat, for drawing the diagram. */
  readonly network: NetworkSnapshot;
  /** Watched tables before the first beat. */
  readonly initialTables: readonly ReplayTable[];
  readonly beats: readonly ReplayBeat[];
  /** True when the frame cap cut the recording short. */
  readonly truncated: boolean;
}

export function recordScenario(
  spec: ScenarioSpec,
  beats: readonly ReplayBeatInput[],
  watch: readonly ReplayWatch[] = [],
): ScenarioRecording {
  if (beats.length > MAX_REPLAY_BEATS) {
    throw new RangeError(`A scenario can have at most ${MAX_REPLAY_BEATS} beats`);
  }
  const sim = buildSimulation(spec);
  const snapshot = (): readonly ReplayTable[] => watch.map((w) => readTable(sim, w));

  let total = 0;
  let truncated = false;
  let pending: Omit<ReplayFrame, 'tables'> | null = null;
  let current: ReplayFrame[] = [];

  const flushPending = (): void => {
    if (pending) current.push({ ...pending, tables: snapshot() });
    pending = null;
  };

  const untap = sim.network.addTap((entry) => {
    flushPending();
    if (total >= MAX_REPLAY_FRAMES) {
      truncated = true;
      return;
    }
    total += 1;
    pending = toFrame(entry);
  });

  const network = networkSnapshot(sim);
  const initialTables = snapshot();
  const recorded: ReplayBeat[] = [];
  try {
    for (const beat of beats) {
      current = [];
      const result = runCommand(sim, beat.device, beat.command);
      sim.runFor(SETTLE_MS);
      flushPending();
      recorded.push({
        device: beat.device,
        command: beat.command,
        ok: result.ok,
        output: result.output,
        frames: current,
        tables: snapshot(),
      });
    }
  } finally {
    untap();
  }
  return { network, initialTables, beats: recorded, truncated };
}

function toFrame(entry: CapturedFrame): Omit<ReplayFrame, 'tables'> {
  return {
    seq: entry.seq,
    time: entry.time,
    linkId: entry.linkId,
    from: entry.from.deviceId,
    fromPort: entry.from.port,
    to: entry.to.deviceId,
    toPort: entry.to.port,
    protocol: protocolOf(entry.frame),
    broadcast: entry.frame.dst === BROADCAST_MAC,
    summary: describeFrame(entry.frame),
    srcMac: entry.frame.src,
    dstMac: entry.frame.dst,
  };
}

export function protocolOf(frame: EthernetFrame): ReplayProtocol {
  const p = frame.payload;
  if (p.kind === 'arp') return 'arp';
  const t = p.payload;
  if (t.protocol === 'icmp') return 'icmp';
  if (t.protocol === 'tcp')
    return /^(GET|POST|HEAD|PUT|DELETE|HTTP\/)/.test(t.data) ? 'http' : 'tcp';
  if (t.data.app === 'dhcp') return 'dhcp';
  if (t.data.app === 'dns') return 'dns';
  return 'udp';
}

function readTable(sim: Simulation, watch: ReplayWatch): ReplayTable {
  const device = sim.device(watch.device);
  const base = { device: watch.device, table: watch.table };
  if (watch.table === 'mac') {
    const rows =
      device instanceof Switch ? device.macTable().map((e) => [e.mac as string, e.port]) : [];
    return { ...base, columns: ['MAC address', 'Port'], rows };
  }
  if (watch.table === 'arp') {
    if (device instanceof Router) {
      return {
        ...base,
        columns: ['IP address', 'MAC address', 'Port'],
        rows: device.arpTable().map((e) => [formatIpv4(e.ip), e.mac as string, e.port]),
      };
    }
    const rows =
      device instanceof Host
        ? device.arpTable().map((e) => [formatIpv4(e.ip), e.mac as string])
        : [];
    return { ...base, columns: ['IP address', 'MAC address'], rows };
  }
  const columns = ['Network', 'Next hop', 'Port', 'Source'];
  if (device instanceof Router) {
    return {
      ...base,
      columns,
      rows: device
        .routingTable()
        .map((r) => [
          formatCidr(r.network),
          r.nextHop === null ? '-' : formatIpv4(r.nextHop),
          r.port ?? '-',
          r.source,
        ]),
    };
  }
  const rows: string[][] = [];
  if (device instanceof Host && device.address) {
    const { address, prefix } = device.address;
    rows.push([
      formatCidr({ address: networkAddress(address, prefix), prefix }),
      '-',
      'eth0',
      'connected',
    ]);
    if (device.gateway !== null)
      rows.push(['0.0.0.0/0', formatIpv4(device.gateway), 'eth0', 'default']);
  }
  return { ...base, columns, rows };
}
