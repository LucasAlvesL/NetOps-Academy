import { Ipv4, formatIpv4 } from '../addressing/ipv4';
import { SimError } from '../errors';
import { Ipv4Packet, TransportPayload, flowPorts, isIcmpError } from '../packets';

/**
 * Cisco-style NAT on a router. Inside interfaces face the private network, outside interfaces
 * the internet. Supported:
 *
 * - PAT (`ip nat inside source list N interface X overload`): many inside hosts share the outside
 *   interface address, told apart by port (or ICMP echo id).
 * - Static NAT (`ip nat inside source static L G`): one inside host is permanently reachable as G.
 * - Static PAT, "port forwarding" (`... static tcp L 3389 G 3389`): one port of an inside host is
 *   exposed to the whole internet — the way most ransomware gangs get in.
 *
 * Translations never expire in the simulator; `clear ip nat translation *` removes dynamic ones.
 */
export type NatProtocol = 'tcp' | 'udp' | 'icmp';

export interface Endpoint {
  readonly ip: Ipv4;
  readonly port: number | null;
}

export interface NatTranslation {
  readonly protocol: NatProtocol | null;
  readonly insideLocal: Endpoint;
  readonly insideGlobal: Endpoint;
  readonly outside: Endpoint | null;
  readonly isStatic: boolean;
}

export interface StaticNat {
  readonly protocol: 'tcp' | 'udp' | null;
  readonly local: Endpoint;
  readonly global: Endpoint;
}

export interface DynamicNat {
  readonly acl: number;
  readonly outsideInterface: string;
}

export class NatTable {
  readonly roles = new Map<string, 'inside' | 'outside'>();
  private readonly statics: StaticNat[] = [];
  private dynamicRule: DynamicNat | null = null;
  private readonly dynamic = new Map<string, NatTranslation>();
  private readonly byGlobal = new Map<string, NatTranslation>();

  get rule(): DynamicNat | null {
    return this.dynamicRule;
  }

  staticRules(): readonly StaticNat[] {
    return [...this.statics];
  }

  setDynamic(rule: DynamicNat | null): void {
    this.dynamicRule = rule;
  }

  addStatic(rule: StaticNat): void {
    const clash = this.statics.find(
      (s) =>
        s.protocol === rule.protocol &&
        ((s.global.ip === rule.global.ip && s.global.port === rule.global.port) ||
          (s.local.ip === rule.local.ip && s.local.port === rule.local.port)),
    );
    if (clash) throw new SimError('invalid-argument', '% Similar static entry already exists');
    this.statics.push(rule);
  }

  removeStatic(rule: StaticNat): boolean {
    const index = this.statics.findIndex(
      (s) =>
        s.protocol === rule.protocol &&
        s.local.ip === rule.local.ip &&
        s.local.port === rule.local.port &&
        s.global.ip === rule.global.ip &&
        s.global.port === rule.global.port,
    );
    if (index < 0) return false;
    this.statics.splice(index, 1);
    return true;
  }

  clearDynamic(): void {
    this.dynamic.clear();
    this.byGlobal.clear();
  }

  /** Static entries first, then dynamic ones, as `show ip nat translations` lists them. */
  translations(): readonly NatTranslation[] {
    return [
      ...this.statics.map((s): NatTranslation => ({
        protocol: s.protocol,
        insideLocal: s.local,
        insideGlobal: s.global,
        outside: null,
        isStatic: true,
      })),
      ...this.dynamic.values(),
    ];
  }

  /**
   * Inside → outside: rewrites the source of a packet leaving through an outside interface.
   * Returns null when no rule applies (the packet then leaves untranslated, as on IOS).
   */
  translateOutbound(
    packet: Ipv4Packet,
    outsideAddress: Ipv4 | null,
    permitted: (acl: number, ip: Ipv4) => boolean,
  ): Ipv4Packet | null {
    const protocol = natProtocol(packet);
    const ports = flowPorts(packet);
    for (const s of this.statics) {
      if (s.local.ip !== packet.src) continue;
      if (s.protocol === null) return withSource(packet, s.global.ip, null);
      if (s.protocol === protocol && ports && s.local.port === ports.src) {
        return withSource(packet, s.global.ip, s.global.port);
      }
    }
    const rule = this.dynamicRule;
    if (!rule || protocol === null || !ports || outsideAddress === null) return null;
    if (!permitted(rule.acl, packet.src)) return null;
    const key = `${protocol}|${packet.src}|${ports.src}`;
    let entry = this.dynamic.get(key);
    if (!entry) {
      const globalPort = this.freePort(protocol, outsideAddress, ports.src);
      entry = {
        protocol,
        insideLocal: { ip: packet.src, port: ports.src },
        insideGlobal: { ip: outsideAddress, port: globalPort },
        outside: { ip: packet.dst, port: ports.dst },
        isStatic: false,
      };
      this.dynamic.set(key, entry);
      this.byGlobal.set(`${protocol}|${outsideAddress}|${globalPort}`, entry);
    }
    return withSource(packet, entry.insideGlobal.ip, entry.insideGlobal.port);
  }

  /** Outside → inside: rewrites the destination of a packet arriving on an outside interface. */
  translateInbound(packet: Ipv4Packet): Ipv4Packet | null {
    const t = packet.payload;
    if (t.protocol === 'icmp' && isIcmpError(t)) {
      // An ICMP error about a translated packet: fix the quoted packet too.
      const inner = this.lookupInside(t.original, 'source');
      if (!inner) return null;
      const original = withSource(t.original, inner.ip, inner.port);
      return { ...packet, dst: inner.ip, payload: { ...t, original } };
    }
    const inside = this.lookupInside(packet, 'destination');
    if (!inside) return null;
    return withDestination(packet, inside.ip, inside.port);
  }

  /** The inside endpoint for a global address/port seen as the packet's source or destination. */
  private lookupInside(packet: Ipv4Packet, side: 'source' | 'destination'): Endpoint | null {
    const protocol = natProtocol(packet);
    const ports = flowPorts(packet);
    const ip = side === 'source' ? packet.src : packet.dst;
    const port = ports ? (side === 'source' ? ports.src : ports.dst) : null;
    if (protocol !== null && port !== null) {
      const dynamic = this.byGlobal.get(`${protocol}|${ip}|${port}`);
      if (dynamic) return dynamic.insideLocal;
      const forward = this.statics.find(
        (s) => s.protocol === protocol && s.global.ip === ip && s.global.port === port,
      );
      if (forward) return forward.local;
    }
    const oneToOne = this.statics.find((s) => s.protocol === null && s.global.ip === ip);
    return oneToOne ? { ip: oneToOne.local.ip, port: null } : null;
  }

  private freePort(protocol: NatProtocol, ip: Ipv4, preferred: number): number {
    const used = (p: number): boolean =>
      this.byGlobal.has(`${protocol}|${ip}|${p}`) ||
      this.statics.some(
        (s) => s.protocol === protocol && s.global.ip === ip && s.global.port === p,
      );
    if (!used(preferred)) return preferred;
    for (let p = 1024; p <= 65_535; p++) if (!used(p)) return p;
    throw new SimError('invalid-argument', 'NAT port pool exhausted');
  }
}

export function formatEndpoint(endpoint: Endpoint | null): string {
  if (!endpoint) return '---';
  return endpoint.port === null
    ? formatIpv4(endpoint.ip)
    : `${formatIpv4(endpoint.ip)}:${endpoint.port}`;
}

function natProtocol(packet: Ipv4Packet): NatProtocol | null {
  const t = packet.payload;
  if (t.protocol === 'icmp')
    return t.type === 'echo-request' || t.type === 'echo-reply' ? 'icmp' : null;
  return t.protocol;
}

function withSource(packet: Ipv4Packet, ip: Ipv4, port: number | null): Ipv4Packet {
  return {
    ...packet,
    src: ip,
    payload: port === null ? packet.payload : withPort(packet.payload, 'src', port),
  };
}

function withDestination(packet: Ipv4Packet, ip: Ipv4, port: number | null): Ipv4Packet {
  return {
    ...packet,
    dst: ip,
    payload: port === null ? packet.payload : withPort(packet.payload, 'dst', port),
  };
}

function withPort(payload: TransportPayload, side: 'src' | 'dst', port: number): TransportPayload {
  if (payload.protocol === 'icmp') {
    return payload.type === 'echo-request' || payload.type === 'echo-reply'
      ? { ...payload, id: port }
      : payload;
  }
  return side === 'src' ? { ...payload, srcPort: port } : { ...payload, dstPort: port };
}
