import { Ipv4 } from '../addressing/ipv4';
import { CapturedFrame } from '../network';
import { EthernetFrame } from '../packets';
import { TimeMs } from '../scheduler';

/**
 * Flow analysis over captured frames: who talks most, and which conversations happened.
 * A frame flooded or switched across several links is the same object and is counted once;
 * a packet routed onward is a new frame on each segment and is counted per segment.
 */
export type FlowProtocol = 'tcp' | 'udp' | 'icmp' | 'arp';

export interface Talker {
  readonly ip: Ipv4;
  /** Frames this address sent. */
  readonly sent: number;
  readonly received: number;
}

/** A bidirectional conversation between two endpoints (Wireshark's "Conversations" view). */
export interface Conversation {
  readonly protocol: FlowProtocol;
  readonly a: Ipv4;
  readonly aPort: number | null;
  readonly b: Ipv4;
  readonly bPort: number | null;
  readonly frames: number;
  readonly first: TimeMs;
  readonly last: TimeMs;
}

export interface FlowSummary {
  readonly frames: number;
  /** Ordered by frames sent, busiest first. */
  readonly talkers: readonly Talker[];
  /** Ordered by frame count, then start time. */
  readonly conversations: readonly Conversation[];
}

/** Unique frames, in capture order. */
export function uniqueFrames(captured: readonly CapturedFrame[]): CapturedFrame[] {
  const seen = new Set<EthernetFrame>();
  return captured.filter((c) => {
    if (seen.has(c.frame)) return false;
    seen.add(c.frame);
    return true;
  });
}

export function summarizeFlows(captured: readonly CapturedFrame[]): FlowSummary {
  const frames = uniqueFrames(captured);
  const talkers = new Map<Ipv4, { ip: Ipv4; sent: number; received: number }>();
  const conversations = new Map<string, MutableConversation>();
  const talker = (ip: Ipv4): { ip: Ipv4; sent: number; received: number } => {
    let t = talkers.get(ip);
    if (!t) {
      t = { ip, sent: 0, received: 0 };
      talkers.set(ip, t);
    }
    return t;
  };

  for (const { frame, time } of frames) {
    const ends = endpoints(frame);
    if (!ends) continue;
    if (ends.src.ip !== 0) talker(ends.src.ip).sent++;
    if (ends.dst.ip !== 0 && ends.dst.ip !== 0xffffffff) talker(ends.dst.ip).received++;
    const [x, y] = order(ends.src, ends.dst);
    const key = `${ends.protocol}|${x.ip}:${x.port}|${y.ip}:${y.port}`;
    const existing = conversations.get(key);
    if (existing) {
      existing.frames++;
      existing.last = time;
    } else {
      conversations.set(key, {
        protocol: ends.protocol,
        a: x.ip,
        aPort: x.port,
        b: y.ip,
        bPort: y.port,
        frames: 1,
        first: time,
        last: time,
      });
    }
  }

  return {
    frames: frames.length,
    talkers: [...talkers.values()].sort((p, q) => q.sent - p.sent || p.ip - q.ip),
    conversations: [...conversations.values()].sort(
      (p, q) => q.frames - p.frames || p.first - q.first,
    ),
  };
}

interface MutableConversation {
  protocol: FlowProtocol;
  a: Ipv4;
  aPort: number | null;
  b: Ipv4;
  bPort: number | null;
  frames: number;
  first: TimeMs;
  last: TimeMs;
}

interface Endpoint {
  readonly ip: Ipv4;
  readonly port: number | null;
}

function endpoints(
  frame: EthernetFrame,
): { protocol: FlowProtocol; src: Endpoint; dst: Endpoint } | null {
  const p = frame.payload;
  if (p.kind === 'arp') {
    return {
      protocol: 'arp',
      src: { ip: p.senderIp, port: null },
      dst: { ip: p.targetIp, port: null },
    };
  }
  const t = p.payload;
  if (t.protocol === 'icmp') {
    return { protocol: 'icmp', src: { ip: p.src, port: null }, dst: { ip: p.dst, port: null } };
  }
  return {
    protocol: t.protocol,
    src: { ip: p.src, port: t.srcPort },
    dst: { ip: p.dst, port: t.dstPort },
  };
}

function order(x: Endpoint, y: Endpoint): [Endpoint, Endpoint] {
  if (x.ip !== y.ip) return x.ip < y.ip ? [x, y] : [y, x];
  return (x.port ?? 0) <= (y.port ?? 0) ? [x, y] : [y, x];
}
