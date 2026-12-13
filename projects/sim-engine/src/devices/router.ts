import { Ipv4, Ipv4Cidr, formatCidr, inSubnet, networkAddress } from '../addressing/ipv4';
import { BROADCAST_MAC, Mac, ZERO_MAC } from '../addressing/mac';
import { SimError } from '../errors';
import { DeviceContext, NetworkDevice } from '../network';
import {
  ArpPacket,
  DHCP_SERVER_PORT,
  EthernetFrame,
  IcmpError,
  Ipv4Packet,
  LIMITED_BROADCAST,
  UnreachableCode,
  isIcmpError,
} from '../packets';
import { TimeMs } from '../scheduler';
import { AccessList, AclAction } from './acl';
import { PingOutcome, PingSession, reasonOf } from './host';
import { NatTable } from './nat';
import { DhcpServer } from './services';

export const ROUTER_TTL = 255;
export const DEFAULT_ROUTER_PORTS = 4;

export interface RouterInterface {
  readonly port: string;
  readonly mac: Mac;
  readonly address: Ipv4Cidr | null;
}

export interface StaticRoute {
  readonly network: Ipv4Cidr;
  readonly nextHop: Ipv4;
}

export type RouteSource = 'connected' | 'local' | 'static';

export interface RouteEntry {
  readonly source: RouteSource;
  readonly network: Ipv4Cidr;
  readonly port: string | null;
  readonly nextHop: Ipv4 | null;
}

export interface RouterArpEntry {
  readonly ip: Ipv4;
  readonly mac: Mac;
  readonly port: string;
  readonly updatedAt: TimeMs;
}

export type AclDirection = 'in' | 'out';

interface Pending {
  readonly port: string;
  readonly packets: Ipv4Packet[];
  readonly failures: (() => void)[];
  attempts: number;
}

type EchoEvent =
  | { readonly kind: 'reply'; readonly packet: Ipv4Packet }
  | { readonly kind: 'error'; readonly from: Ipv4; readonly error: IcmpError };

const ARP_RETRIES = 3;
const ARP_RETRY_MS = 1_000;
const ARP_CACHE_TTL_MS = 4 * 60 * 60_000; // IOS default: 4 hours
const MAX_QUEUED = 100;

/**
 * IPv4 router: one MAC and address per interface, connected and static routes chosen by longest
 * prefix, TTL decremented on every hop, ICMP errors (time exceeded, unreachable, administratively
 * prohibited), access lists, NAT and a DHCP server. Interfaces only route while they are up
 * (enabled, with a working cable), so `shutdown` removes their connected routes, as on real routers.
 *
 * Packet order follows IOS: inbound ACL → NAT outside-to-inside → routing → NAT inside-to-outside →
 * outbound ACL. Router-originated packets skip outbound ACLs, as on IOS.
 *
 * Simplification: packets wait in a queue while ARP resolves (IOS would drop the first one).
 */
export class Router implements NetworkDevice {
  readonly kind = 'router';
  readonly ports: readonly string[];
  readonly nat = new NatTable();
  readonly dhcp = new DhcpServer();
  private readonly interfaces = new Map<string, { mac: Mac; address: Ipv4Cidr | null }>();
  private readonly routes: StaticRoute[] = [];
  private readonly acls = new Map<number, AccessList>();
  private readonly accessGroups = new Map<string, { in: number | null; out: number | null }>();
  private readonly arpCache = new Map<Ipv4, RouterArpEntry>();
  private readonly pending = new Map<Ipv4, Pending>();
  private readonly echoWaiters = new Map<string, (event: EchoEvent) => void>();
  private nextEchoId = 1;

  constructor(
    readonly id: string,
    readonly name: string,
    private readonly ctx: DeviceContext,
    macs: readonly Mac[],
    /** Whether a port is enabled and has a working cable. */
    private readonly portUp: (port: string) => boolean,
  ) {
    if (macs.length < 1 || macs.length > 16) {
      throw new SimError('invalid-argument', `A router needs 1-16 interfaces, got ${macs.length}`);
    }
    this.ports = macs.map((_, i) => `Gi0/${i}`);
    this.ports.forEach((port, i) => {
      this.interfaces.set(port, { mac: macs[i] as Mac, address: null });
    });
  }

  interfaceList(): readonly RouterInterface[] {
    return this.ports.map((port) => ({ port, ...this.iface(port) }));
  }

  /** Sets or removes an interface address. Two interfaces may not share a subnet. */
  setAddress(port: string, cidr: Ipv4Cidr | null): void {
    const iface = this.iface(port);
    if (cidr) {
      for (const [other, entry] of this.interfaces) {
        if (other === port || !entry.address) continue;
        const shorter = Math.min(cidr.prefix, entry.address.prefix);
        if (
          networkAddress(cidr.address, shorter) === networkAddress(entry.address.address, shorter)
        ) {
          throw new SimError(
            'invalid-argument',
            `${formatCidr(cidr)} overlaps with ${other} (${formatCidr(entry.address)})`,
          );
        }
      }
    }
    this.interfaces.set(port, { ...iface, address: cidr });
  }

  staticRoutes(): readonly StaticRoute[] {
    return [...this.routes];
  }

  addStaticRoute(route: StaticRoute): void {
    const normal = normalize(route);
    if (!this.routes.some((r) => sameRoute(r, normal))) this.routes.push(normal);
  }

  removeStaticRoute(route: StaticRoute): boolean {
    const index = this.routes.findIndex((r) => sameRoute(r, normalize(route)));
    if (index < 0) return false;
    this.routes.splice(index, 1);
    return true;
  }

  accessList(number: number, create = false): AccessList | undefined {
    let acl = this.acls.get(number);
    if (!acl && create) {
      acl = new AccessList(number);
      this.acls.set(number, acl);
    }
    return acl;
  }

  removeAccessList(number: number): boolean {
    return this.acls.delete(number);
  }

  accessLists(): readonly AccessList[] {
    return [...this.acls.values()].sort((a, b) => a.number - b.number);
  }

  accessGroup(port: string, direction: AclDirection): number | null {
    this.iface(port);
    return this.accessGroups.get(port)?.[direction] ?? null;
  }

  setAccessGroup(port: string, direction: AclDirection, number: number | null): void {
    this.iface(port);
    const current = this.accessGroups.get(port) ?? { in: null, out: null };
    this.accessGroups.set(port, { ...current, [direction]: number });
  }

  /** The routing table as `show ip route` lists it: connected, local and usable static routes. */
  routingTable(): readonly RouteEntry[] {
    const entries: RouteEntry[] = [];
    for (const port of this.ports) {
      const address = this.iface(port).address;
      if (!address || !this.portUp(port)) continue;
      entries.push({
        source: 'connected',
        network: {
          address: networkAddress(address.address, address.prefix),
          prefix: address.prefix,
        },
        port,
        nextHop: null,
      });
      entries.push({
        source: 'local',
        network: { address: address.address, prefix: 32 },
        port,
        nextHop: null,
      });
    }
    for (const route of this.routes) {
      if (this.resolveConnected(route.nextHop)) {
        entries.push({
          source: 'static',
          network: route.network,
          port: null,
          nextHop: route.nextHop,
        });
      }
    }
    return entries;
  }

  arpTable(): readonly RouterArpEntry[] {
    const now = this.ctx.now();
    return [...this.arpCache.values()]
      .filter((e) => now - e.updatedAt <= ARP_CACHE_TTL_MS)
      .sort((a, b) => a.ip - b.ip);
  }

  /** Longest-prefix match; returns the exit interface and the next-hop address to ARP for. */
  lookup(dst: Ipv4): { port: string; nextHop: Ipv4 } | null {
    let best: { prefix: number; port: string; nextHop: Ipv4 } | null = null;
    for (const entry of this.routingTable()) {
      if (entry.source === 'local' || !inSubnet(dst, entry.network)) continue;
      if (best && best.prefix >= entry.network.prefix) continue;
      if (entry.source === 'connected' && entry.port) {
        best = { prefix: entry.network.prefix, port: entry.port, nextHop: dst };
      } else if (entry.nextHop !== null) {
        const port = this.resolveConnected(entry.nextHop);
        if (port) best = { prefix: entry.network.prefix, port, nextHop: entry.nextHop };
      }
    }
    return best ? { port: best.port, nextHop: best.nextHop } : null;
  }

  receive(port: string, frame: EthernetFrame): void {
    const iface = this.iface(port);
    if (frame.dst !== iface.mac && frame.dst !== BROADCAST_MAC) return;
    if (frame.payload.kind === 'arp') this.handleArp(port, frame.payload);
    else this.handleIpv4(port, frame.payload);
  }

  /** Cisco-style ping from the router: probes one after another, each with its own timeout. */
  ping(target: Ipv4, count = 5, timeoutMs = 2_000): PingSession {
    const session = {
      target,
      count,
      intervalMs: 0,
      timeoutMs,
      outcomes: [] as PingOutcome[],
      done: false,
      error: null as string | null,
    };
    const id = this.nextEchoId++ & 0xffff;
    const probe = (seq: number): void => {
      if (seq > count) {
        session.done = true;
        return;
      }
      const key = `${id}:${seq}`;
      const sentAt = this.ctx.now();
      let settled = false;
      const settle = (outcome: PingOutcome): void => {
        if (settled) return;
        settled = true;
        this.echoWaiters.delete(key);
        session.outcomes.push(outcome);
        this.ctx.schedule(0, () => probe(seq + 1));
      };
      const hop = this.lookup(target);
      const source = hop ? (this.iface(hop.port).address?.address ?? null) : null;
      if (source === null) {
        settle({ seq, kind: 'unreachable' });
        return;
      }
      this.echoWaiters.set(key, (event) =>
        settle(
          event.kind === 'reply'
            ? { seq, kind: 'reply', rttMs: this.ctx.now() - sentAt, ttl: event.packet.ttl }
            : { seq, kind: 'icmp-error', from: event.from, reason: reasonOf(event.error) },
        ),
      );
      this.originate(
        {
          kind: 'ipv4',
          src: source,
          dst: target,
          ttl: ROUTER_TTL,
          payload: { protocol: 'icmp', type: 'echo-request', id, seq },
        },
        () => settle({ seq, kind: 'timeout' }),
      );
      this.ctx.schedule(timeoutMs, () => settle({ seq, kind: 'timeout' }));
    };
    this.ctx.schedule(0, () => probe(1));
    return session;
  }

  private handleArp(port: string, arp: ArpPacket): void {
    const { mac, address } = this.iface(port);
    if (!address) return;
    if (arp.targetIp === address.address) {
      this.learn(arp.senderIp, arp.senderMac, port);
      if (arp.op === 'request') {
        this.ctx.transmit(port, {
          src: mac,
          dst: arp.senderMac,
          payload: {
            kind: 'arp',
            op: 'reply',
            senderMac: mac,
            senderIp: address.address,
            targetMac: arp.senderMac,
            targetIp: arp.senderIp,
          },
        });
      }
    } else if (this.arpCache.has(arp.senderIp)) {
      this.learn(arp.senderIp, arp.senderMac, port);
    }
  }

  private handleIpv4(inPort: string, packet: Ipv4Packet): void {
    const inAcl = this.accessGroup(inPort, 'in');
    if (inAcl !== null && this.filter(inAcl, packet) === 'deny') {
      this.sendError(packet, 'dest-unreachable', 'admin-prohibited', inPort);
      return;
    }
    if (packet.dst === LIMITED_BROADCAST) {
      this.deliverLocally(inPort, packet); // limited broadcasts never cross a router
      return;
    }
    let current = packet;
    let translated = false;
    if (this.nat.roles.get(inPort) === 'outside') {
      const inside = this.nat.translateInbound(packet);
      if (inside) {
        current = inside;
        translated = true;
      }
    }
    if (!translated && this.ownsAddress(current.dst)) {
      this.deliverLocally(inPort, current);
      return;
    }
    if (current.ttl <= 1) {
      this.sendError(current, 'time-exceeded', null, inPort);
      return;
    }
    const hop = this.lookup(current.dst);
    if (!hop) {
      this.sendError(current, 'dest-unreachable', 'net', inPort);
      return;
    }
    let outgoing: Ipv4Packet = { ...current, ttl: current.ttl - 1 };
    if (this.nat.roles.get(inPort) === 'inside' && this.nat.roles.get(hop.port) === 'outside') {
      const outsidePort = this.nat.rule?.outsideInterface ?? hop.port;
      const global = this.nat.translateOutbound(
        outgoing,
        this.interfaces.get(outsidePort)?.address?.address ?? null,
        (acl, ip) => this.acls.get(acl)?.permitsSource(ip) ?? false,
      );
      if (global) outgoing = global;
    }
    const outAcl = this.accessGroup(hop.port, 'out');
    if (outAcl !== null && this.filter(outAcl, outgoing) === 'deny') {
      this.sendError(current, 'dest-unreachable', 'admin-prohibited', inPort);
      return;
    }
    this.transmitVia(hop, outgoing);
  }

  /** IOS treats an access-group that names a missing list as "permit everything". */
  private filter(number: number, packet: Ipv4Packet): AclAction {
    return this.acls.get(number)?.evaluate(packet) ?? 'permit';
  }

  private deliverLocally(inPort: string, packet: Ipv4Packet): void {
    const broadcast = packet.dst === LIMITED_BROADCAST;
    const t = packet.payload;
    if (t.protocol === 'icmp') {
      if (broadcast) return;
      if (t.type === 'echo-request') {
        this.originate({
          kind: 'ipv4',
          src: packet.dst,
          dst: packet.src,
          ttl: ROUTER_TTL,
          payload: { protocol: 'icmp', type: 'echo-reply', id: t.id, seq: t.seq },
        });
      } else if (t.type === 'echo-reply') {
        this.echoWaiters.get(`${t.id}:${t.seq}`)?.({ kind: 'reply', packet });
      } else if (isIcmpError(t)) {
        const original = t.original.payload;
        if (original.protocol === 'icmp' && original.type === 'echo-request') {
          this.echoWaiters.get(`${original.id}:${original.seq}`)?.({
            kind: 'error',
            from: packet.src,
            error: t,
          });
        }
      }
      return;
    }
    if (t.protocol === 'udp') {
      const address = this.iface(inPort).address;
      if (t.dstPort === DHCP_SERVER_PORT && address) {
        const reply = this.dhcp.handle(t.data, { from: packet.src, local: address });
        if (reply) {
          this.ctx.transmit(inPort, {
            src: this.iface(inPort).mac,
            dst: BROADCAST_MAC,
            payload: {
              kind: 'ipv4',
              src: address.address,
              dst: LIMITED_BROADCAST,
              ttl: ROUTER_TTL,
              payload: { protocol: 'udp', srcPort: t.dstPort, dstPort: t.srcPort, data: reply },
            },
          });
        }
        return;
      }
      if (!broadcast) this.sendError(packet, 'dest-unreachable', 'port', inPort);
      return;
    }
    if (!broadcast && !t.flags.rst) {
      // No TCP services on this router: refuse like any closed port.
      this.originate({
        kind: 'ipv4',
        src: packet.dst,
        dst: packet.src,
        ttl: ROUTER_TTL,
        payload: {
          protocol: 'tcp',
          srcPort: t.dstPort,
          dstPort: t.srcPort,
          seq: t.flags.ack ? t.ack : 0,
          ack: (t.seq + 1) >>> 0,
          flags: { rst: true, ack: true },
          data: '',
        },
      });
    }
  }

  /** ICMP error back to a packet's sender, from the interface it arrived on. Never about errors. */
  private sendError(
    original: Ipv4Packet,
    type: IcmpError['type'],
    code: UnreachableCode | null,
    inPort: string,
  ): void {
    const t = original.payload;
    if (t.protocol === 'icmp' && t.type !== 'echo-request' && t.type !== 'echo-reply') return;
    if (original.src === 0 || original.dst === LIMITED_BROADCAST) return;
    const source = this.iface(inPort).address?.address;
    if (source === undefined) return;
    this.originate({
      kind: 'ipv4',
      src: source,
      dst: original.src,
      ttl: ROUTER_TTL,
      payload: { protocol: 'icmp', type, code, original },
    });
  }

  /** Router-originated packets: routed normally, but never filtered by outbound ACLs. */
  private originate(packet: Ipv4Packet, onFail?: () => void): void {
    const hop = this.lookup(packet.dst);
    if (!hop) {
      onFail?.();
      return;
    }
    this.transmitVia(hop, packet, onFail);
  }

  private transmitVia(
    hop: { port: string; nextHop: Ipv4 },
    packet: Ipv4Packet,
    onFail?: () => void,
  ): void {
    const neighbour = this.arpCache.get(hop.nextHop);
    if (neighbour && this.ctx.now() - neighbour.updatedAt <= ARP_CACHE_TTL_MS) {
      this.ctx.transmit(hop.port, {
        src: this.iface(hop.port).mac,
        dst: neighbour.mac,
        payload: packet,
      });
      return;
    }
    const existing = this.pending.get(hop.nextHop);
    if (existing) {
      if (existing.packets.length >= MAX_QUEUED) existing.packets.shift();
      existing.packets.push(packet);
      if (onFail) existing.failures.push(onFail);
      return;
    }
    const entry: Pending = {
      port: hop.port,
      packets: [packet],
      failures: onFail ? [onFail] : [],
      attempts: 0,
    };
    this.pending.set(hop.nextHop, entry);
    this.solicit(hop.nextHop, entry);
  }

  private resolveConnected(ip: Ipv4): string | null {
    for (const port of this.ports) {
      const address = this.iface(port).address;
      if (address && this.portUp(port) && inSubnet(ip, address)) return port;
    }
    return null;
  }

  private ownsAddress(ip: Ipv4): boolean {
    return [...this.interfaces.values()].some((i) => i.address?.address === ip);
  }

  private learn(ip: Ipv4, mac: Mac, port: string): void {
    this.arpCache.set(ip, { ip, mac, port, updatedAt: this.ctx.now() });
    const waiting = this.pending.get(ip);
    if (!waiting) return;
    this.pending.delete(ip);
    for (const packet of waiting.packets) {
      this.ctx.transmit(waiting.port, {
        src: this.iface(waiting.port).mac,
        dst: mac,
        payload: packet,
      });
    }
  }

  private solicit(ip: Ipv4, entry: Pending): void {
    if (this.pending.get(ip) !== entry) return;
    const { mac, address } = this.iface(entry.port);
    if (!address || entry.attempts >= ARP_RETRIES) {
      this.pending.delete(ip);
      for (const fail of entry.failures) fail();
      return;
    }
    entry.attempts++;
    this.ctx.transmit(entry.port, {
      src: mac,
      dst: BROADCAST_MAC,
      payload: {
        kind: 'arp',
        op: 'request',
        senderMac: mac,
        senderIp: address.address,
        targetMac: ZERO_MAC,
        targetIp: ip,
      },
    });
    this.ctx.schedule(ARP_RETRY_MS, () => this.solicit(ip, entry));
  }

  private iface(port: string): { mac: Mac; address: Ipv4Cidr | null } {
    const iface = this.interfaces.get(port);
    if (!iface) throw new SimError('unknown-port', `${this.name} has no interface "${port}"`);
    return iface;
  }
}

function normalize(route: StaticRoute): StaticRoute {
  return {
    network: {
      address: networkAddress(route.network.address, route.network.prefix),
      prefix: route.network.prefix,
    },
    nextHop: route.nextHop,
  };
}

function sameRoute(a: StaticRoute, b: StaticRoute): boolean {
  return (
    a.network.address === b.network.address &&
    a.network.prefix === b.network.prefix &&
    a.nextHop === b.nextHop
  );
}
