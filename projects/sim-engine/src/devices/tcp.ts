import { Ipv4 } from '../addressing/ipv4';
import { SimError } from '../errors';
import { TcpFlags, TcpSegment, utf8Length } from '../packets';
import { TimeMs } from '../scheduler';
import { TcpService } from './services';

/**
 * A small TCP: three-way handshake, data, FIN teardown and RST for closed ports. Enough to show
 * real connection behaviour in a capture and to tell "refused" (RST) from "filtered" (ICMP) from
 * "timed out" (silently dropped) — the three answers every port scan and firewall test hinges on.
 *
 * Simplifications: the network never loses or reorders segments, so there are no retransmissions,
 * windows or congestion control. Each request fits in one segment.
 */
export type TcpOutcome = 'open' | 'refused' | 'timeout' | 'unreachable' | 'filtered' | 'no-route';

export interface TcpSession {
  readonly target: Ipv4;
  readonly port: number;
  readonly outcome: TcpOutcome | null;
  /** Everything the server sent (banner and/or response). */
  readonly response: string;
  readonly done: boolean;
}

export interface ConnectOptions {
  /** Sent right after the handshake. */
  readonly request?: string | null;
  /** Wait for the server to send something (a banner or a response) before closing. */
  readonly read?: boolean;
  readonly timeoutMs?: number;
  /** How long to wait for data when reading. Default 1 s. */
  readonly readTimeoutMs?: number;
}

export interface TcpIo {
  now(): TimeMs;
  schedule(delayMs: number, action: () => void): void;
  localAddress(): Ipv4 | null;
  services(): ReadonlyMap<number, TcpService>;
  /** Sends a segment; returns false when there is no route at all. */
  send(dst: Ipv4, segment: TcpSegment, onUnreachable?: () => void): boolean;
}

export interface SocketInfo {
  readonly localPort: number;
  readonly remote: Ipv4;
  readonly remotePort: number;
  readonly state: string;
}

type State = 'syn-sent' | 'syn-received' | 'established' | 'closing';

interface MutableSession {
  target: Ipv4;
  port: number;
  outcome: TcpOutcome | null;
  response: string;
  done: boolean;
}

interface Connection {
  readonly localPort: number;
  readonly remote: Ipv4;
  readonly remotePort: number;
  state: State;
  sndNxt: number;
  rcvNxt: number;
  finSent: boolean;
  received: string;
  readonly service: TcpService | null;
  readonly session: MutableSession | null;
  readonly options: ConnectOptions;
}

const FIRST_EPHEMERAL_PORT = 49_152;

export class TcpStack {
  private readonly connections = new Map<string, Connection>();
  private nextPort = FIRST_EPHEMERAL_PORT;
  private issCounter = 0;

  constructor(
    private readonly io: TcpIo,
    private readonly seed: number,
  ) {}

  /** Sockets as `ss` lists them. */
  sockets(): readonly SocketInfo[] {
    return [...this.connections.values()].map((c) => ({
      localPort: c.localPort,
      remote: c.remote,
      remotePort: c.remotePort,
      state:
        c.state === 'syn-sent'
          ? 'SYN-SENT'
          : c.state === 'syn-received'
            ? 'SYN-RECV'
            : c.state === 'established'
              ? 'ESTAB'
              : 'LAST-ACK',
    }));
  }

  connect(target: Ipv4, port: number, options: ConnectOptions = {}): TcpSession {
    if (!Number.isInteger(port) || port < 1 || port > 65_535) {
      throw new SimError('invalid-argument', `Invalid port ${port}`);
    }
    const session: MutableSession = { target, port, outcome: null, response: '', done: false };
    if (this.io.localAddress() === null) {
      session.outcome = 'no-route';
      session.done = true;
      return session;
    }
    const conn: Connection = {
      localPort: this.allocatePort(),
      remote: target,
      remotePort: port,
      state: 'syn-sent',
      sndNxt: 0,
      rcvNxt: 0,
      finSent: false,
      received: '',
      service: null,
      session,
      options,
    };
    const iss = this.nextIss();
    conn.sndNxt = add(iss, 1);
    this.connections.set(keyOf(conn.localPort, target, port), conn);
    const sent = this.io.send(target, segment(conn, iss, 0, { syn: true }), () =>
      this.fail(conn, 'unreachable'),
    );
    if (!sent) {
      this.fail(conn, 'no-route');
      return session;
    }
    this.io.schedule(options.timeoutMs ?? 5_000, () => {
      if (session.outcome === null) this.fail(conn, 'timeout');
    });
    return session;
  }

  receive(from: Ipv4, seg: TcpSegment): void {
    const conn = this.connections.get(keyOf(seg.dstPort, from, seg.srcPort));
    if (!conn) {
      this.handleUnknown(from, seg);
      return;
    }
    if (seg.flags.rst) {
      this.fail(conn, conn.state === 'syn-sent' ? 'refused' : (conn.session?.outcome ?? 'refused'));
      this.connections.delete(keyOf(conn.localPort, conn.remote, conn.remotePort));
      return;
    }
    if (conn.state === 'syn-sent') {
      if (seg.flags.syn && seg.flags.ack && seg.ack === conn.sndNxt) {
        conn.rcvNxt = add(seg.seq, 1);
        conn.state = 'established';
        this.reply(conn, { ack: true });
        this.clientEstablished(conn);
      }
      return;
    }
    if (conn.state === 'syn-received') {
      if (seg.flags.ack && seg.ack === conn.sndNxt) {
        conn.state = 'established';
        if (conn.service?.banner) this.sendData(conn, `${conn.service.banner}\r\n`, false);
      } else {
        return;
      }
    }
    this.handleData(conn, seg);
  }

  /** An ICMP error quoting one of our segments: the connection attempt failed. */
  icmpError(localPort: number, remote: Ipv4, remotePort: number, outcome: TcpOutcome): void {
    const conn = this.connections.get(keyOf(localPort, remote, remotePort));
    if (conn) this.fail(conn, outcome);
  }

  private clientEstablished(conn: Connection): void {
    const session = conn.session;
    if (!session) return;
    session.outcome = 'open';
    const request = conn.options.request ?? null;
    if (request !== null) this.sendData(conn, request, false);
    if (request === null && !conn.options.read) {
      session.done = true;
      this.close(conn);
      return;
    }
    // Reading: finish when the server closes, or when it goes quiet.
    this.io.schedule(conn.options.readTimeoutMs ?? 1_000, () => {
      if (session.done) return;
      session.done = true;
      this.close(conn);
    });
  }

  private handleData(conn: Connection, seg: TcpSegment): void {
    const length = utf8Length(seg.data);
    if (length > 0 && seg.seq === conn.rcvNxt) {
      conn.rcvNxt = add(conn.rcvNxt, length);
      conn.received += seg.data;
      if (conn.session) conn.session.response += seg.data;
    }
    if (seg.flags.fin) {
      conn.rcvNxt = add(conn.rcvNxt, 1);
      if (conn.session) conn.session.done = true;
      if (conn.finSent) {
        this.reply(conn, { ack: true });
        this.forget(conn);
      } else {
        conn.finSent = true;
        conn.state = 'closing';
        this.reply(conn, { fin: true, ack: true });
        conn.sndNxt = add(conn.sndNxt, 1);
      }
      return;
    }
    if (conn.state === 'closing' && conn.finSent && seg.ack === conn.sndNxt && length === 0) {
      this.forget(conn); // the peer acknowledged our FIN
      return;
    }
    if (length === 0) return;
    const answer = conn.service?.respond(conn.received) ?? null;
    if (answer !== null) {
      this.sendData(conn, answer, true);
    } else {
      this.reply(conn, { ack: true });
    }
  }

  private handleUnknown(from: Ipv4, seg: TcpSegment): void {
    if (seg.flags.rst) return;
    const service = this.io.services().get(seg.dstPort);
    if (seg.flags.syn && !seg.flags.ack && service) {
      const iss = this.nextIss();
      const conn: Connection = {
        localPort: seg.dstPort,
        remote: from,
        remotePort: seg.srcPort,
        state: 'syn-received',
        sndNxt: add(iss, 1),
        rcvNxt: add(seg.seq, 1),
        finSent: false,
        received: '',
        service,
        session: null,
        options: {},
      };
      this.connections.set(keyOf(conn.localPort, from, conn.remotePort), conn);
      this.io.send(from, segment(conn, iss, conn.rcvNxt, { syn: true, ack: true }));
      return;
    }
    // Closed port (or a stray segment): answer with a reset, like every real TCP stack.
    const length = utf8Length(seg.data) + (seg.flags.syn ? 1 : 0) + (seg.flags.fin ? 1 : 0);
    this.io.send(from, {
      protocol: 'tcp',
      srcPort: seg.dstPort,
      dstPort: seg.srcPort,
      seq: seg.flags.ack ? seg.ack : 0,
      ack: add(seg.seq, length),
      flags: { rst: true, ack: true },
      data: '',
    });
  }

  private sendData(conn: Connection, data: string, fin: boolean): void {
    const seq = conn.sndNxt;
    conn.sndNxt = add(conn.sndNxt, utf8Length(data) + (fin ? 1 : 0));
    if (fin) {
      conn.finSent = true;
      conn.state = 'closing';
    }
    this.io.send(
      conn.remote,
      segment(conn, seq, conn.rcvNxt, { psh: true, ack: true, fin: fin || undefined }, data),
    );
  }

  private close(conn: Connection): void {
    if (
      conn.finSent ||
      !this.connections.has(keyOf(conn.localPort, conn.remote, conn.remotePort))
    ) {
      return;
    }
    conn.finSent = true;
    conn.state = 'closing';
    this.reply(conn, { fin: true, ack: true });
    conn.sndNxt = add(conn.sndNxt, 1);
  }

  private reply(conn: Connection, flags: TcpFlags): void {
    this.io.send(conn.remote, segment(conn, conn.sndNxt, conn.rcvNxt, flags));
  }

  private fail(conn: Connection, outcome: TcpOutcome): void {
    const session = conn.session;
    if (session && session.outcome === null) session.outcome = outcome;
    if (session) session.done = true;
    if (outcome !== 'open') this.forget(conn);
  }

  private forget(conn: Connection): void {
    this.connections.delete(keyOf(conn.localPort, conn.remote, conn.remotePort));
  }

  private allocatePort(): number {
    const port = this.nextPort;
    this.nextPort = this.nextPort >= 65_535 ? FIRST_EPHEMERAL_PORT : this.nextPort + 1;
    return port;
  }

  /** Deterministic initial sequence numbers, different on every host. */
  private nextIss(): number {
    this.issCounter++;
    return (Math.imul(this.seed ^ 0x9e3779b9, 2_654_435_761) + this.issCounter * 64_000) >>> 0;
  }
}

/** A stable number from a string (device ids), for seeding per-device values. */
export function hashString(text: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16_777_619);
  }
  return hash >>> 0;
}

function segment(
  conn: Connection,
  seq: number,
  ack: number,
  flags: TcpFlags,
  data = '',
): TcpSegment {
  return {
    protocol: 'tcp',
    srcPort: conn.localPort,
    dstPort: conn.remotePort,
    seq: seq >>> 0,
    ack: flags.ack ? ack >>> 0 : 0,
    flags,
    data,
  };
}

function keyOf(localPort: number, remote: Ipv4, remotePort: number): string {
  return `${localPort}|${remote}|${remotePort}`;
}

function add(a: number, b: number): number {
  return (a + b) >>> 0;
}
