import {
  CapturedFrame,
  InspectedFrame,
  Simulation,
  Ipv4Packet,
  describeFrame,
  describeIcmp,
  describeUdpPayload,
  isIcmpError,
  tcpFlagsText,
  formatIpv4,
  formatPortRef,
  inspectFrame,
  networkSnapshot,
  runCommand,
  buildSimulation,
  completeCommand,
  type CompletionResult,
  type GradeReport,
} from '@netops/sim-engine';
import { gradeLab, previewLab, startLab } from '../learning/lab-checks';
import {
  CaptureEntry,
  CommandResponse,
  GradeResponse,
  LabRequest,
  LabResponseMap,
  LabUpdate,
  LiveStep,
} from './lab-protocol';

/**
 * Owns one running lab. Synchronous and framework-free: the Web Worker runs it off the main
 * thread, and tests (or browsers without workers) run it directly.
 */
export class LabRuntime {
  private lab: LiveStep | null = null;
  private sim: Simulation | null = null;
  private lastSeq = 0;
  /** Every command run since the lab started, so `preview` can rebuild the same network. */
  private history: { readonly device: string; readonly line: string }[] = [];

  handle<T extends LabRequest>(request: T): LabResponseMap[T['type']] {
    // Each branch returns the response type for its request; the map ties the two together.
    switch (request.type) {
      case 'start':
        return this.start(request.lab) as LabResponseMap[T['type']];
      case 'command':
        return this.command(request.device, request.line) as LabResponseMap[T['type']];
      case 'complete':
        return this.complete(request.device, request.line) as LabResponseMap[T['type']];
      case 'grade':
        return this.grade() as LabResponseMap[T['type']];
      case 'preview':
        return this.preview() as LabResponseMap[T['type']];
      case 'inspect':
        return this.inspect(request.seq) as LabResponseMap[T['type']];
    }
  }

  /** Builds the lab from its starting state (also used to reset it). */
  start(lab: LiveStep): LabUpdate {
    this.lab = lab;
    this.sim = lab.kind === 'lab' ? startLab(lab) : buildSimulation(lab.scenario);
    this.lastSeq = 0;
    this.history = [];
    return this.update();
  }

  command(device: string, line: string): CommandResponse {
    this.history.push({ device, line });
    const result = runCommand(this.simulation(), device, line);
    return { ...this.update(), result };
  }

  /** Tab completion and suggestions; never changes the network. */
  complete(device: string, line: string): CompletionResult {
    return completeCommand(this.simulation(), device, line);
  }

  grade(): GradeResponse {
    const lab = this.labStep();
    if (lab.kind !== 'lab') throw new Error('Guided steps are not graded');
    const report = gradeLab(this.simulation(), lab);
    return { ...this.update(), report };
  }

  /**
   * Grades a copy of the network without touching the real one: the checks send pings and
   * fill ARP caches, so running them on the live lab would change what the student sees.
   * The engine is deterministic, so replaying the commands on a fresh build gives the same state.
   * shortcut: replays every command each time; fine for lab-sized histories, snapshot the
   * simulation instead if replays ever get slow.
   */
  preview(): GradeReport {
    const lab = this.labStep();
    if (lab.kind !== 'lab') throw new Error('Guided steps are not graded');
    const copy = startLab(lab);
    for (const { device, line } of this.history) runCommand(copy, device, line);
    return previewLab(this.simulation(), copy, lab);
  }

  inspect(seq: number): InspectedFrame | null {
    const captured = this.simulation()
      .network.capture()
      .find((c) => c.seq === seq);
    return captured ? inspectFrame(captured.frame) : null;
  }

  private update(): LabUpdate {
    const sim = this.simulation();
    const fresh = sim.network.capture().filter((c) => c.seq > this.lastSeq);
    this.lastSeq = fresh.at(-1)?.seq ?? this.lastSeq;
    return {
      snapshot: networkSnapshot(sim),
      frames: fresh.map(toEntry),
      activeLinks: [...new Set(fresh.map((c) => c.linkId))],
    };
  }

  private simulation(): Simulation {
    if (!this.sim) throw new Error('The lab has not been started');
    return this.sim;
  }

  private labStep(): LiveStep {
    if (!this.lab) throw new Error('The lab has not been started');
    return this.lab;
  }
}

export function toEntry(captured: CapturedFrame): CaptureEntry {
  const frame = captured.frame;
  const payload = frame.payload;
  const info =
    payload.kind === 'arp' ? describeFrame(frame).replace(/^ARP, /, '') : infoOf(payload);
  return {
    seq: captured.seq,
    time: captured.time,
    linkId: captured.linkId,
    from: formatPortRef(captured.from),
    to: formatPortRef(captured.to),
    protocol: payload.kind === 'arp' ? 'ARP' : protocolOf(payload),
    source: payload.kind === 'arp' ? frame.src : formatIpv4(payload.src),
    destination: payload.kind === 'arp' ? frame.dst : formatIpv4(payload.dst),
    info,
  };
}

/** Wireshark's Protocol column: the highest layer it recognises. */
function protocolOf(packet: Ipv4Packet): CaptureEntry['protocol'] {
  const t = packet.payload;
  if (t.protocol === 'icmp') return 'ICMP';
  if (t.protocol === 'udp')
    return t.data.app === 'dhcp' ? 'DHCP' : t.data.app === 'dns' ? 'DNS' : 'UDP';
  return t.data !== '' && (t.srcPort === 80 || t.dstPort === 80) ? 'HTTP' : 'TCP';
}

function infoOf(packet: Ipv4Packet): string {
  const t = packet.payload;
  if (t.protocol === 'icmp') {
    if (isIcmpError(t)) return describeIcmp(t);
    return `Echo (ping) ${t.type === 'echo-request' ? 'request' : 'reply'}  id=0x${t.id.toString(16).padStart(4, '0')}, seq=${t.seq}, ttl=${packet.ttl}`;
  }
  if (t.protocol === 'udp') return describeUdpPayload(t.data);
  const firstLine = t.data.split('\r\n')[0] ?? '';
  return firstLine !== '' && protocolOf(packet) === 'HTTP'
    ? firstLine
    : `${t.srcPort} → ${t.dstPort} [${tcpFlagsText(t.flags)}] Seq=${t.seq} Len=${t.data.length}`;
}
