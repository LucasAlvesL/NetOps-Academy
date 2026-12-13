import { parseCidr, parseIpv4 } from '../addressing/ipv4';
import { BROADCAST_MAC, Mac, randomMac } from '../addressing/mac';
import { HOST_PORT } from '../devices/host';
import { DhcpServer, normalizeName } from '../devices/services';
import { TcpSession } from '../devices/tcp';
import { SimError } from '../errors';
import {
  DHCP_CLIENT_PORT,
  DHCP_SERVER_PORT,
  DhcpMessage,
  EthernetFrame,
  LIMITED_BROADCAST,
} from '../packets';
import { TimeMs } from '../scheduler';
import { Simulation } from '../simulation';

/**
 * Scripted attackers for the Attack Anatomy labs. Each attack runs from a host in the scenario,
 * is deterministic for a given seed, and leaves evidence in the capture for students to find.
 * These are simulations of how the attacks behave on the wire, not tools.
 *
 * DNS spoofing assumes an on-path attacker (shared medium, or after ARP spoofing): the attacker
 * sees every query through the network tap and races the real server.
 */
export type AttackSpec =
  | {
      /** Forged ARP replies telling `victim` that `impersonate` lives at the attacker's MAC. */
      readonly kind: 'arp-spoof';
      readonly from: string;
      /** Host id of the victim. */
      readonly victim: string;
      /** The address to impersonate, usually the default gateway. */
      readonly impersonate: string;
      readonly startMs?: number;
      readonly intervalMs?: number;
      readonly count?: number;
    }
  | {
      /** TCP connect scan: one handshake attempt per port. */
      readonly kind: 'port-scan';
      readonly from: string;
      readonly target: string;
      readonly ports: readonly number[];
      readonly startMs?: number;
      /** Gap between probes. Default 20 ms. */
      readonly delayMs?: number;
    }
  | {
      /** DHCP discovers and requests from random MACs until the pool is empty. */
      readonly kind: 'dhcp-starvation';
      readonly from: string;
      readonly count?: number;
      readonly startMs?: number;
      readonly delayMs?: number;
    }
  | {
      /** The attacker starts its own DHCP server, handing out itself as gateway and DNS. */
      readonly kind: 'rogue-dhcp';
      readonly from: string;
      /** The network to hand out, e.g. "192.168.1.0/24". */
      readonly network: string;
      readonly gateway: string;
      readonly dns?: string;
      readonly startMs?: number;
    }
  | {
      /** Forged DNS answers for `name`, pointing it at `answer`. */
      readonly kind: 'dns-spoof';
      readonly from: string;
      readonly name: string;
      readonly answer: string;
      readonly startMs?: number;
    };

export interface AttackRecord {
  readonly spec: AttackSpec;
  /** When the attack started, or null if it has not started yet. */
  readonly startedAt: TimeMs | null;
  /** Frames the attacker injected (for a port scan: probes started). */
  readonly framesSent: number;
  /** Port scan only: ports that answered the handshake. */
  readonly openPorts: readonly number[];
}

interface MutableRecord {
  spec: AttackSpec;
  startedAt: TimeMs | null;
  framesSent: number;
  sessions: { port: number; session: TcpSession }[];
}

const records = new WeakMap<Simulation, MutableRecord[]>();

/** Attacks scheduled in this simulation, in the order they were launched. */
export function attacksIn(sim: Simulation): readonly AttackRecord[] {
  return (records.get(sim) ?? []).map((r) => ({
    spec: r.spec,
    startedAt: r.startedAt,
    framesSent: r.framesSent,
    openPorts: r.sessions
      .filter((s) => s.session.outcome === 'open')
      .map((s) => s.port)
      .sort((a, b) => a - b),
  }));
}

export const MAX_ATTACK_FRAMES = 500;

/** Validates and schedules an attack. Throws SimError for an invalid spec. */
export function launchAttack(sim: Simulation, spec: AttackSpec): void {
  const attacker = sim.host(spec.from);
  const record: MutableRecord = { spec, startedAt: null, framesSent: 0, sessions: [] };
  const list = records.get(sim) ?? [];
  list.push(record);
  records.set(sim, list);

  const start = spec.startMs ?? 0;
  if (!(start >= 0)) throw new SimError('invalid-argument', 'startMs must not be negative');
  const ref = { deviceId: attacker.id, port: HOST_PORT };
  const inject = (frame: EthernetFrame): void => {
    if (record.framesSent >= MAX_ATTACK_FRAMES) return;
    record.framesSent++;
    sim.network.transmit(ref, frame);
  };
  const at = (delay: number, action: () => void): void =>
    sim.scheduler.schedule(delay, () => {
      record.startedAt ??= sim.now;
      action();
    });

  switch (spec.kind) {
    case 'arp-spoof': {
      const victim = sim.host(spec.victim);
      const impersonate = parseIpv4(spec.impersonate);
      const count = bounded(spec.count ?? 10, 1, 100, 'count');
      const interval = bounded(spec.intervalMs ?? 2_000, 10, 60_000, 'intervalMs');
      for (let i = 0; i < count; i++) {
        at(start + i * interval, () => {
          const victimIp = victim.address?.address;
          if (victimIp === undefined) return;
          inject({
            src: attacker.mac,
            dst: victim.mac,
            payload: {
              kind: 'arp',
              op: 'reply',
              senderMac: attacker.mac,
              senderIp: impersonate,
              targetMac: victim.mac,
              targetIp: victimIp,
            },
          });
        });
      }
      return;
    }
    case 'port-scan': {
      const target = parseIpv4(spec.target);
      if (spec.ports.length < 1 || spec.ports.length > 200) {
        throw new SimError('invalid-argument', 'A port scan needs 1-200 ports');
      }
      const delay = bounded(spec.delayMs ?? 20, 1, 10_000, 'delayMs');
      spec.ports.forEach((port, i) => {
        bounded(port, 1, 65_535, 'port');
        at(start + i * delay, () => {
          const session = attacker.connect(target, port, { timeoutMs: 1_500 });
          record.framesSent++;
          record.sessions.push({ port, session });
        });
      });
      return;
    }
    case 'dhcp-starvation': {
      const count = bounded(spec.count ?? 60, 1, 250, 'count');
      const delay = bounded(spec.delayMs ?? 20, 1, 10_000, 'delayMs');
      const fakes = new Set<Mac>();
      const requested = new Set<Mac>();
      const untap = sim.network.addTap(({ frame }) => {
        const offer = dhcpOf(frame);
        if (offer?.op !== 'offer' || !fakes.has(offer.clientMac)) return;
        if (requested.has(offer.clientMac)) return; // the same broadcast seen on another link
        requested.add(offer.clientMac);
        sim.scheduler.schedule(0, () =>
          inject(
            dhcpFrame(offer.clientMac, {
              ...offer,
              op: 'request',
              requestedIp: offer.yiaddr,
              yiaddr: 0,
            }),
          ),
        );
      });
      for (let i = 0; i < count; i++) {
        at(start + i * delay, () => {
          const mac = randomMac(sim.rng);
          fakes.add(mac);
          inject(
            dhcpFrame(mac, {
              app: 'dhcp',
              op: 'discover',
              xid: sim.rng.int(1, 0x7fffffff),
              clientMac: mac,
              ciaddr: 0,
              yiaddr: 0,
              serverId: null,
              requestedIp: null,
              prefix: null,
              router: null,
              dns: null,
              leaseSeconds: null,
            }),
          );
        });
      }
      sim.scheduler.schedule(start + count * delay + 5_000, untap);
      return;
    }
    case 'rogue-dhcp': {
      const server = new DhcpServer();
      const pool = server.pool('ROGUE');
      pool.network = parseCidr(spec.network);
      pool.router = parseIpv4(spec.gateway);
      pool.dns = spec.dns === undefined ? null : parseIpv4(spec.dns);
      at(start, () => attacker.addUdpService(server));
      return;
    }
    case 'dns-spoof': {
      const name = normalizeName(spec.name);
      const answer = parseIpv4(spec.answer);
      const answered = new Set<string>();
      at(start, () => {
        sim.network.addTap(({ frame, from }) => {
          if (from.deviceId === attacker.id) return;
          const p = frame.payload;
          if (p.kind !== 'ipv4' || p.payload.protocol !== 'udp') return;
          const udp = p.payload;
          const query = udp.data;
          if (query.app !== 'dns' || query.response || normalizeName(query.name) !== name) return;
          const key = `${p.src}|${udp.srcPort}|${query.id}`;
          if (answered.has(key)) return;
          answered.add(key);
          sim.scheduler.schedule(0, () =>
            inject({
              src: attacker.mac,
              dst: frame.src,
              payload: {
                kind: 'ipv4',
                src: p.dst,
                dst: p.src,
                ttl: 64,
                payload: {
                  protocol: 'udp',
                  srcPort: 53,
                  dstPort: udp.srcPort,
                  data: {
                    app: 'dns',
                    id: query.id,
                    response: true,
                    name: query.name,
                    rcode: 'noerror',
                    answers: [{ name: query.name, ip: answer, ttl: 300 }],
                  },
                },
              },
            }),
          );
        });
      });
      return;
    }
  }
}

/** A one-line description of an attack, e.g. for a lab briefing. */
export function describeAttack(spec: AttackSpec): string {
  switch (spec.kind) {
    case 'arp-spoof':
      return `${spec.from} claims ${spec.impersonate} in ARP replies to ${spec.victim}`;
    case 'port-scan':
      return `${spec.from} probes ${spec.ports.length} TCP ports on ${spec.target}`;
    case 'dhcp-starvation':
      return `${spec.from} requests DHCP leases from many fake MAC addresses`;
    case 'rogue-dhcp':
      return `${spec.from} runs an unauthorised DHCP server for ${spec.network}`;
    case 'dns-spoof':
      return `${spec.from} forges DNS answers for ${spec.name}`;
  }
}

function dhcpOf(frame: EthernetFrame): DhcpMessage | null {
  const p = frame.payload;
  if (p.kind !== 'ipv4' || p.payload.protocol !== 'udp') return null;
  return p.payload.data.app === 'dhcp' ? p.payload.data : null;
}

function dhcpFrame(mac: Mac, message: DhcpMessage): EthernetFrame {
  return {
    src: mac,
    dst: BROADCAST_MAC,
    payload: {
      kind: 'ipv4',
      src: 0,
      dst: LIMITED_BROADCAST,
      ttl: 64,
      payload: {
        protocol: 'udp',
        srcPort: DHCP_CLIENT_PORT,
        dstPort: DHCP_SERVER_PORT,
        data: { ...message, clientMac: mac },
      },
    },
  };
}

function bounded(value: number, min: number, max: number, name: string): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new SimError('invalid-argument', `${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}
