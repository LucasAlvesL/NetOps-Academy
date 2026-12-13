import {
  Ipv4,
  Ipv4Cidr,
  broadcastAddress,
  formatIpv4,
  inSubnet,
  networkAddress,
} from '../addressing/ipv4';
import { Mac } from '../addressing/mac';
import { SimError } from '../errors';
import { DhcpMessage, DnsMessage, UdpPayload, utf8Length } from '../packets';

/**
 * Application services that hosts (and, for DHCP, routers) run. They are deliberately small:
 * enough protocol to show real exchanges in a capture, and the classic ways each one goes wrong.
 */

/** A listening TCP service. A banner is sent as soon as a client connects (SSH, SMTP, ...). */
export interface TcpService {
  readonly port: number;
  readonly name: string;
  readonly banner: string | null;
  /** Answers a request; the server then closes the connection. Null means "keep reading". */
  respond(request: string): string | null;
}

export function tcpService(port: number, name: string, banner: string | null = null): TcpService {
  validatePort(port);
  return { port, name, banner, respond: () => null };
}

/** A minimal HTTP/1.1 server: every GET returns the page; other methods get 405. */
export function httpService(port: number, body: string, server = 'nginx'): TcpService {
  validatePort(port);
  const response = (status: string, content: string): string =>
    [
      `HTTP/1.1 ${status}`,
      `Server: ${server}`,
      'Content-Type: text/html',
      `Content-Length: ${utf8Length(content)}`,
      'Connection: close',
      '',
      content,
    ].join('\r\n');
  return {
    port,
    name: 'http',
    banner: null,
    respond: (request) => {
      if (!request.includes('\r\n\r\n')) return null; // wait for the whole request header
      return request.startsWith('GET ')
        ? response('200 OK', body)
        : response('405 Method Not Allowed', 'Method Not Allowed\n');
    },
  };
}

export function httpRequest(hostHeader: string, path: string): string {
  return [
    `GET ${path} HTTP/1.1`,
    `Host: ${hostHeader}`,
    'User-Agent: curl/8.5.0',
    'Accept: */*',
    '',
    '',
  ].join('\r\n');
}

/** Splits an HTTP response into its status line and body. */
export function parseHttpResponse(text: string): { status: string; body: string } | null {
  const split = text.indexOf('\r\n\r\n');
  if (!text.startsWith('HTTP/') || split < 0) return null;
  return { status: text.slice(0, text.indexOf('\r\n')), body: text.slice(split + 4) };
}

export interface UdpRequestContext {
  readonly from: Ipv4;
  /** The address of the interface the request arrived on. */
  readonly local: Ipv4Cidr;
}

export interface UdpService {
  readonly port: number;
  readonly name: string;
  /** DHCP answers by broadcast, because the client has no address yet. */
  readonly broadcastReply: boolean;
  handle(request: UdpPayload, ctx: UdpRequestContext): UdpPayload | null;
}

export const DNS_TTL_SECONDS = 300;

/** Authoritative-only DNS server for A records. Names are case-insensitive. */
export class DnsServer implements UdpService {
  readonly port = 53;
  readonly name = 'domain';
  readonly broadcastReply = false;
  private readonly records = new Map<string, Ipv4>();

  constructor(records: Readonly<Record<string, Ipv4>> = {}) {
    for (const [name, ip] of Object.entries(records)) this.setRecord(name, ip);
  }

  setRecord(name: string, ip: Ipv4): void {
    this.records.set(normalizeName(name), ip);
  }

  recordList(): readonly { name: string; ip: Ipv4 }[] {
    return [...this.records].map(([name, ip]) => ({ name, ip }));
  }

  handle(request: UdpPayload): UdpPayload | null {
    if (request.app !== 'dns' || request.response) return null;
    const ip = this.records.get(normalizeName(request.name));
    const reply: DnsMessage = {
      app: 'dns',
      id: request.id,
      response: true,
      name: request.name,
      rcode: ip === undefined ? 'nxdomain' : 'noerror',
      answers: ip === undefined ? [] : [{ name: request.name, ip, ttl: DNS_TTL_SECONDS }],
    };
    return reply;
  }
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\.$/, '');
}

export interface DhcpPool {
  readonly name: string;
  network: Ipv4Cidr | null;
  router: Ipv4 | null;
  dns: Ipv4 | null;
  leaseSeconds: number;
}

export interface DhcpBinding {
  readonly ip: Ipv4;
  readonly mac: Mac;
  readonly pool: string;
}

/**
 * DHCP server (DORA: discover, offer, request, ack). It hands out the lowest free address of the
 * pool that matches the interface a request arrived on. Like IOS, it never checks whether an
 * address is already used statically: excluding those is the administrator's job, and forgetting
 * to is a classic cause of address conflicts.
 */
export class DhcpServer implements UdpService {
  readonly port = 67;
  readonly name = 'bootps';
  readonly broadcastReply = true;
  private readonly pools = new Map<string, DhcpPool>();
  private readonly excluded: { start: Ipv4; end: Ipv4 }[] = [];
  private readonly bindings = new Map<Mac, DhcpBinding>();
  private readonly offers = new Map<Mac, Ipv4>();

  pool(name: string): DhcpPool {
    let pool = this.pools.get(name);
    if (!pool) {
      pool = { name, network: null, router: null, dns: null, leaseSeconds: 86_400 };
      this.pools.set(name, pool);
    }
    return pool;
  }

  removePool(name: string): boolean {
    for (const [mac, binding] of this.bindings) {
      if (binding.pool === name) this.bindings.delete(mac);
    }
    return this.pools.delete(name);
  }

  poolList(): readonly DhcpPool[] {
    return [...this.pools.values()];
  }

  exclude(start: Ipv4, end: Ipv4 = start): void {
    if (end < start) {
      throw new SimError('invalid-argument', 'The end address must not be lower than the start');
    }
    this.excluded.push({ start, end });
  }

  exclusions(): readonly { start: Ipv4; end: Ipv4 }[] {
    return [...this.excluded];
  }

  bindingList(): readonly DhcpBinding[] {
    return [...this.bindings.values()].sort((a, b) => a.ip - b.ip);
  }

  clearBindings(): void {
    this.bindings.clear();
    this.offers.clear();
  }

  handle(request: UdpPayload, ctx: UdpRequestContext): UdpPayload | null {
    if (request.app !== 'dhcp') return null;
    const pool = [...this.pools.values()].find(
      (p) => p.network !== null && inSubnet(ctx.local.address, p.network),
    );
    if (!pool?.network) return null;
    switch (request.op) {
      case 'discover': {
        const ip = this.chooseAddress(pool, request.clientMac, ctx.local.address);
        if (ip === null) return null; // pool exhausted: the client simply gets no offer
        this.offers.set(request.clientMac, ip);
        return this.reply('offer', request, ip, pool, ctx.local.address);
      }
      case 'request': {
        if (request.serverId !== null && request.serverId !== ctx.local.address) {
          this.offers.delete(request.clientMac); // the client chose another server
          return null;
        }
        const wanted = request.requestedIp ?? request.ciaddr;
        const valid =
          wanted !== 0 &&
          (this.offers.get(request.clientMac) === wanted ||
            this.bindings.get(request.clientMac)?.ip === wanted);
        if (!valid) return this.reply('nak', request, 0, pool, ctx.local.address);
        this.offers.delete(request.clientMac);
        this.bindings.set(request.clientMac, {
          ip: wanted,
          mac: request.clientMac,
          pool: pool.name,
        });
        return this.reply('ack', request, wanted, pool, ctx.local.address);
      }
      case 'release':
        if (this.bindings.get(request.clientMac)?.ip === request.ciaddr) {
          this.bindings.delete(request.clientMac);
        }
        return null;
      default:
        return null;
    }
  }

  private chooseAddress(pool: DhcpPool, mac: Mac, serverIp: Ipv4): Ipv4 | null {
    const network = pool.network;
    if (!network) return null;
    const existing = this.bindings.get(mac);
    if (existing && existing.pool === pool.name) return existing.ip;
    const offered = this.offers.get(mac);
    if (offered !== undefined && inSubnet(offered, network)) return offered;
    const taken = new Set<Ipv4>([
      ...[...this.bindings.values()].map((b) => b.ip),
      ...[...this.offers.entries()].filter(([m]) => m !== mac).map(([, ip]) => ip),
    ]);
    const first = networkAddress(network.address, network.prefix) + 1;
    const last = broadcastAddress(network.address, network.prefix) - 1;
    for (let ip = first; ip <= last; ip++) {
      if (ip === serverIp || ip === pool.router || taken.has(ip)) continue;
      if (this.excluded.some((r) => ip >= r.start && ip <= r.end)) continue;
      return ip >>> 0;
    }
    return null;
  }

  private reply(
    op: 'offer' | 'ack' | 'nak',
    request: DhcpMessage,
    ip: Ipv4,
    pool: DhcpPool,
    serverIp: Ipv4,
  ): DhcpMessage {
    const full = op !== 'nak';
    return {
      app: 'dhcp',
      op,
      xid: request.xid,
      clientMac: request.clientMac,
      ciaddr: 0,
      yiaddr: ip,
      serverId: serverIp,
      requestedIp: null,
      prefix: full ? (pool.network?.prefix ?? null) : null,
      router: full ? pool.router : null,
      dns: full ? pool.dns : null,
      leaseSeconds: full ? pool.leaseSeconds : null,
    };
  }
}

export function describePool(pool: DhcpPool): string {
  return pool.network
    ? `${pool.name} ${formatIpv4(pool.network.address)}/${pool.network.prefix}`
    : pool.name;
}

function validatePort(port: number): void {
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new SimError('invalid-argument', `Invalid port ${port}`);
  }
}
