import { Ipv4, Ipv4Cidr, formatIpv4, inSubnet } from '../addressing/ipv4';
import { BROADCAST_MAC, Mac, ZERO_MAC } from '../addressing/mac';
import { SimError } from '../errors';
import { DeviceContext, NetworkDevice } from '../network';
import {
  ArpPacket,
  DEFAULT_TTL,
  DHCP_CLIENT_PORT,
  DHCP_SERVER_PORT,
  DNS_PORT,
  DhcpMessage,
  EthernetFrame,
  IcmpError,
  IcmpMessage,
  Ipv4Packet,
  LIMITED_BROADCAST,
  TransportPayload,
  UdpDatagram,
  UdpPayload,
  isIcmpError,
} from '../packets';
import { TimeMs } from '../scheduler';
import { TcpService, UdpService, normalizeName } from './services';
import { ConnectOptions, SocketInfo, TcpOutcome, TcpSession, TcpStack, hashString } from './tcp';

export const HOST_PORT = 'eth0';
export const TRACEROUTE_BASE_PORT = 33_434;

export interface HostOptions {
  readonly mac: Mac;
  readonly address?: Ipv4Cidr | null;
  readonly gateway?: Ipv4 | null;
  readonly dns?: Ipv4 | null;
  /** How long a learned neighbour stays usable. Default 60 s. */
  readonly arpCacheTtlMs?: number;
  /** Time between ARP requests for one address. Default 1 s. */
  readonly arpRetryMs?: number;
  /** ARP requests sent before giving up (Linux sends 3). */
  readonly arpRetries?: number;
}

export interface ArpEntry {
  readonly ip: Ipv4;
  readonly mac: Mac;
  readonly updatedAt: TimeMs;
}

export type SendFailure = 'no-address' | 'network-unreachable';

/** Why an ICMP error came back, in the words Linux tools use. */
export type IcmpErrorReason =
  'net-unreachable' | 'host-unreachable' | 'port-unreachable' | 'filtered' | 'ttl-exceeded';

export type PingOutcome =
  | { readonly seq: number; readonly kind: 'reply'; readonly rttMs: number; readonly ttl: number }
  | { readonly seq: number; readonly kind: 'timeout' }
  | { readonly seq: number; readonly kind: 'unreachable' }
  | {
      readonly seq: number;
      readonly kind: 'icmp-error';
      readonly from: Ipv4;
      readonly reason: IcmpErrorReason;
    };

export interface PingOptions {
  readonly count?: number;
  readonly intervalMs?: number;
  /** Per-probe timeout. Default 4 s, longer than ARP resolution (3 × 1 s) so failures report as unreachable. */
  readonly timeoutMs?: number;
}

export interface PingSession {
  readonly target: Ipv4;
  readonly count: number;
  readonly intervalMs: number;
  readonly timeoutMs: number;
  /** Outcomes in the order they happened. */
  readonly outcomes: readonly PingOutcome[];
  readonly done: boolean;
  /** Set when ping could not start at all (like `connect: Network is unreachable`). */
  readonly error: string | null;
}

export type DnsLookupOutcome = 'resolved' | 'nxdomain' | 'timeout' | 'no-server' | 'unreachable';

export interface DnsLookup {
  readonly name: string;
  readonly server: Ipv4 | null;
  readonly outcome: DnsLookupOutcome | null;
  readonly addresses: readonly Ipv4[];
  readonly done: boolean;
}

export interface DhcpLease {
  readonly address: Ipv4Cidr;
  readonly router: Ipv4 | null;
  readonly dns: Ipv4 | null;
  readonly server: Ipv4;
  readonly leaseSeconds: number;
}

export interface DhcpSession {
  readonly outcome: 'bound' | 'no-offer' | 'nak' | null;
  readonly lease: DhcpLease | null;
  readonly done: boolean;
}

export interface TracerouteHop {
  readonly ttl: number;
  readonly from: Ipv4 | null;
  readonly rttMs: number | null;
  /** How the probe ended: an intermediate router, the destination itself, an error, or silence. */
  readonly kind: 'router' | 'destination' | 'timeout' | IcmpErrorReason;
}

export interface TracerouteSession {
  readonly target: Ipv4;
  readonly maxHops: number;
  readonly hops: readonly TracerouteHop[];
  readonly done: boolean;
  readonly error: string | null;
}

export interface ListeningSocket {
  readonly protocol: 'tcp' | 'udp';
  readonly port: number;
  readonly name: string;
}

type IcmpOrData =
  | { readonly kind: 'data'; readonly packet: Ipv4Packet; readonly data: UdpPayload }
  | { readonly kind: 'icmp'; readonly from: Ipv4; readonly error: IcmpError };

interface PendingResolution {
  readonly packets: Ipv4Packet[];
  readonly failures: (() => void)[];
  attempts: number;
}

type EchoEvent =
  | { readonly kind: 'reply'; readonly packet: Ipv4Packet }
  | { readonly kind: 'error'; readonly from: Ipv4; readonly error: IcmpError };

const MAX_QUEUED_PER_NEIGHBOUR = 100;
const FIRST_UDP_CLIENT_PORT = 40_000;

/**
 * An end host with one interface (eth0): IPv4 address, default gateway, ARP, ICMP, UDP and TCP,
 * DHCP and DNS clients, and optional services. It does not forward packets. ARP behaviour follows
 * Linux closely enough to show real attacks: a reply about an address already in the cache
 * overwrites it, even if nobody asked.
 */
export class Host implements NetworkDevice {
  readonly kind = 'host';
  readonly ports: readonly string[] = [HOST_PORT];
  readonly mac: Mac;

  private addressState: Ipv4Cidr | null = null;
  private gatewayState: Ipv4 | null = null;
  private dnsState: Ipv4 | null = null;
  private leaseState: DhcpLease | null = null;
  private readonly arpCache = new Map<Ipv4, ArpEntry>();
  /** `nud permanent` entries: never age out and ignore ARP traffic (the anti-spoofing fix). */
  private readonly permanentArp = new Set<Ipv4>();
  private readonly pending = new Map<Ipv4, PendingResolution>();
  private readonly echoWaiters = new Map<string, (event: EchoEvent) => void>();
  private readonly udpWaiters = new Map<number, (event: IcmpOrData) => void>();
  private readonly tcpServices = new Map<number, TcpService>();
  private readonly udpServices = new Map<number, UdpService>();
  private readonly tcp: TcpStack;
  private readonly arpCacheTtlMs: number;
  private readonly arpRetryMs: number;
  private readonly arpRetries: number;
  private nextEchoId = 1;
  private nextUdpPort = FIRST_UDP_CLIENT_PORT;
  private nextId: number;

  constructor(
    readonly id: string,
    readonly name: string,
    private readonly ctx: DeviceContext,
    options: HostOptions,
  ) {
    this.mac = options.mac;
    this.arpCacheTtlMs = positive(options.arpCacheTtlMs ?? 60_000, 'ARP cache lifetime');
    this.arpRetryMs = positive(options.arpRetryMs ?? 1_000, 'ARP retry interval');
    this.arpRetries = options.arpRetries ?? 3;
    if (!Number.isInteger(this.arpRetries) || this.arpRetries < 1) {
      throw new SimError('invalid-argument', 'ARP retries must be a positive integer');
    }
    this.setAddress(options.address ?? null);
    this.setGateway(options.gateway ?? null);
    this.dnsState = options.dns ?? null;
    const seed = hashString(id);
    this.nextId = seed & 0xffff;
    this.tcp = new TcpStack(
      {
        now: () => this.ctx.now(),
        schedule: (delay, action) => this.ctx.schedule(delay, action),
        localAddress: () => this.addressState?.address ?? null,
        services: () => this.tcpServices,
        send: (dst, segment, onUnreachable) => this.sendIpv4(dst, segment, onUnreachable) === null,
      },
      seed,
    );
  }

  get address(): Ipv4Cidr | null {
    return this.addressState;
  }

  get gateway(): Ipv4 | null {
    return this.gatewayState;
  }

  get dns(): Ipv4 | null {
    return this.dnsState;
  }

  /** The DHCP lease the current address came from, or null if it was set by hand. */
  get lease(): DhcpLease | null {
    return this.leaseState;
  }

  /** Sets or removes the interface address. Removing it also removes the default route. */
  setAddress(cidr: Ipv4Cidr | null): void {
    this.addressState = cidr;
    this.leaseState = null;
    if (cidr === null || (this.gatewayState !== null && !inSubnet(this.gatewayState, cidr))) {
      this.gatewayState = null;
    }
  }

  /** Like `ip route add default via X`: the gateway must be reachable on the local subnet. */
  setGateway(ip: Ipv4 | null): void {
    if (ip !== null && (this.addressState === null || !inSubnet(ip, this.addressState))) {
      throw new SimError(
        'invalid-argument',
        `Nexthop has invalid gateway: ${formatIpv4(ip)} is not on a connected network`,
      );
    }
    this.gatewayState = ip;
  }

  /** The resolver (nameserver in /etc/resolv.conf). */
  setDns(ip: Ipv4 | null): void {
    this.dnsState = ip;
  }

  private readonly stoppedServices = new Map<
    string,
    | { readonly protocol: 'tcp'; readonly service: TcpService }
    | { readonly protocol: 'udp'; readonly service: UdpService }
  >();

  addTcpService(service: TcpService): void {
    this.tcpServices.set(service.port, service);
  }

  addUdpService(service: UdpService): void {
    this.udpServices.set(service.port, service);
  }

  removeService(protocol: 'tcp' | 'udp', port: number): boolean {
    return protocol === 'tcp' ? this.tcpServices.delete(port) : this.udpServices.delete(port);
  }

  /** Stops a running service by name (`systemctl stop`). It keeps its settings for a restart. */
  stopService(name: string): boolean {
    for (const [port, service] of this.tcpServices) {
      if (service.name !== name) continue;
      this.tcpServices.delete(port);
      this.stoppedServices.set(name, { protocol: 'tcp', service });
      return true;
    }
    for (const [port, service] of this.udpServices) {
      if (service.name !== name) continue;
      this.udpServices.delete(port);
      this.stoppedServices.set(name, { protocol: 'udp', service });
      return true;
    }
    return false;
  }

  /** Starts a stopped service again. Fails if it is unknown or its port is now taken. */
  startService(name: string): boolean {
    const entry = this.stoppedServices.get(name);
    if (!entry) return false;
    if (entry.protocol === 'tcp') {
      if (this.tcpServices.has(entry.service.port)) return false;
      this.tcpServices.set(entry.service.port, entry.service);
    } else {
      if (this.udpServices.has(entry.service.port)) return false;
      this.udpServices.set(entry.service.port, entry.service);
    }
    this.stoppedServices.delete(name);
    return true;
  }

  /** Every service this host knows, running or stopped. */
  services(): readonly (ListeningSocket & { readonly running: boolean })[] {
    return [
      ...this.listening().map((s) => ({ ...s, running: true })),
      ...[...this.stoppedServices.values()].map((e) => ({
        protocol: e.protocol,
        port: e.service.port,
        name: e.service.name,
        running: false,
      })),
    ];
  }

  udpService(port: number): UdpService | undefined {
    return this.udpServices.get(port);
  }

  listening(): readonly ListeningSocket[] {
    return [
      ...[...this.tcpServices.values()].map((s) => ({
        protocol: 'tcp' as const,
        port: s.port,
        name: s.name,
      })),
      ...[...this.udpServices.values()].map((s) => ({
        protocol: 'udp' as const,
        port: s.port,
        name: s.name,
      })),
    ].sort((a, b) => a.port - b.port);
  }

  tcpSockets(): readonly SocketInfo[] {
    return this.tcp.sockets();
  }

  /** Neighbours still considered valid, ordered by address. */
  arpTable(): readonly ArpEntry[] {
    const now = this.ctx.now();
    return [...this.arpCache.values()]
      .filter(
        (entry) => this.permanentArp.has(entry.ip) || now - entry.updatedAt <= this.arpCacheTtlMs,
      )
      .sort((a, b) => a.ip - b.ip);
  }

  isStaticArp(ip: Ipv4): boolean {
    return this.permanentArp.has(ip);
  }

  /** `ip neigh replace <ip> lladdr <mac> nud permanent`. */
  addStaticArp(ip: Ipv4, mac: Mac): void {
    this.permanentArp.delete(ip);
    this.learn(ip, mac);
    this.permanentArp.add(ip);
  }

  removeStaticArp(ip: Ipv4): boolean {
    if (!this.permanentArp.delete(ip)) return false;
    this.arpCache.delete(ip);
    return true;
  }

  /** Addresses being resolved right now (shown as INCOMPLETE by `ip neigh`). */
  pendingResolutions(): readonly Ipv4[] {
    return [...this.pending.keys()].sort((a, b) => a - b);
  }

  /** Like `ip neigh flush all`: permanent entries stay. */
  flushArp(): void {
    for (const ip of this.arpCache.keys()) {
      if (!this.permanentArp.has(ip)) this.arpCache.delete(ip);
    }
  }

  receive(_port: string, frame: EthernetFrame): void {
    // The NIC only accepts frames for its own MAC or broadcast (no promiscuous mode).
    if (frame.dst !== this.mac && frame.dst !== BROADCAST_MAC) return;
    if (frame.payload.kind === 'arp') {
      this.handleArp(frame.payload);
    } else {
      this.handleIpv4(frame.payload);
    }
  }

  /** Sends an IPv4 packet, resolving the next hop with ARP when needed. */
  sendIpv4(
    dst: Ipv4,
    payload: TransportPayload,
    onUnreachable?: () => void,
    ttl = DEFAULT_TTL,
  ): SendFailure | null {
    const address = this.addressState;
    if (!address) return 'no-address';
    const packet: Ipv4Packet = { kind: 'ipv4', src: address.address, dst, ttl, payload };

    if (dst === LIMITED_BROADCAST) {
      this.ctx.transmit(HOST_PORT, { src: this.mac, dst: BROADCAST_MAC, payload: packet });
      return null;
    }
    if (dst === address.address) {
      this.ctx.schedule(0, () => this.handleIpv4(packet)); // loopback: never touches the wire
      return null;
    }
    const nextHop = inSubnet(dst, address) ? dst : this.gatewayState;
    if (nextHop === null) return 'network-unreachable';

    const neighbour = this.lookupArp(nextHop);
    if (neighbour) {
      this.ctx.transmit(HOST_PORT, { src: this.mac, dst: neighbour.mac, payload: packet });
    } else {
      this.queueForResolution(nextHop, packet, onUnreachable);
    }
    return null;
  }

  ping(target: Ipv4, options: PingOptions = {}): PingSession {
    const count = options.count ?? 4;
    const intervalMs = options.intervalMs ?? 1_000;
    const timeoutMs = options.timeoutMs ?? 4_000;
    if (!Number.isInteger(count) || count < 1 || count > 100) {
      throw new SimError('invalid-argument', 'ping count must be between 1 and 100');
    }
    positive(intervalMs, 'ping interval');
    positive(timeoutMs, 'ping timeout');

    const session = {
      target,
      count,
      intervalMs,
      timeoutMs,
      outcomes: [] as PingOutcome[],
      done: false,
      error: null as string | null,
    };
    const id = this.nextEchoId++ & 0xffff;
    const finished = new Set<number>();
    const settle = (outcome: PingOutcome): void => {
      if (session.done || finished.has(outcome.seq)) return;
      finished.add(outcome.seq);
      session.outcomes.push(outcome);
      if (finished.size === count) session.done = true;
    };

    for (let seq = 1; seq <= count; seq++) {
      this.ctx.schedule((seq - 1) * intervalMs, () => {
        if (session.done) return;
        const sentAt = this.ctx.now();
        const key = `${id}:${seq}`;
        this.echoWaiters.set(key, (event) =>
          settle(
            event.kind === 'reply'
              ? { seq, kind: 'reply', rttMs: this.ctx.now() - sentAt, ttl: event.packet.ttl }
              : { seq, kind: 'icmp-error', from: event.from, reason: reasonOf(event.error) },
          ),
        );
        const failure = this.sendIpv4(
          target,
          { protocol: 'icmp', type: 'echo-request', id, seq },
          () => {
            if (this.echoWaiters.delete(key)) settle({ seq, kind: 'unreachable' });
          },
        );
        if (failure) {
          this.echoWaiters.delete(key);
          session.error = 'Network is unreachable';
          session.done = true;
          return;
        }
        this.ctx.schedule(timeoutMs, () => {
          if (this.echoWaiters.delete(key)) settle({ seq, kind: 'timeout' });
        });
      });
    }
    return session;
  }

  /** Opens a TCP connection (and optionally sends a request), like nc or curl. */
  connect(target: Ipv4, port: number, options: ConnectOptions = {}): TcpSession {
    return this.tcp.connect(target, port, options);
  }

  /** Asks the configured DNS server for an A record. */
  resolve(name: string, timeoutMs = 2_000): DnsLookup {
    const lookup = {
      name: normalizeName(name),
      server: this.dnsState,
      outcome: null as DnsLookupOutcome | null,
      addresses: [] as Ipv4[],
      done: false,
    };
    const server = this.dnsState;
    if (server === null || this.addressState === null) {
      lookup.outcome = 'no-server';
      lookup.done = true;
      return lookup;
    }
    const id = this.nextId++ & 0xffff;
    this.udpExchange(
      server,
      DNS_PORT,
      { app: 'dns', id, response: false, name: lookup.name, rcode: 'noerror', answers: [] },
      timeoutMs,
      (event) => {
        if (event === null) {
          lookup.outcome = 'timeout';
        } else if (event.kind === 'icmp') {
          lookup.outcome = 'unreachable';
        } else if (event.data.app === 'dns' && event.data.id === id) {
          lookup.outcome = event.data.rcode === 'noerror' ? 'resolved' : 'nxdomain';
          lookup.addresses = event.data.answers.map((a) => a.ip);
        } else {
          return false; // not our answer: keep waiting
        }
        lookup.done = true;
        return true;
      },
      () => {
        lookup.outcome = 'unreachable';
        lookup.done = true;
      },
    );
    return lookup;
  }

  /**
   * DHCP client (dhclient): broadcasts a discover, takes the FIRST offer that arrives, requests it
   * and configures the interface from the ack. Taking the first offer is what lets a rogue DHCP
   * server on the LAN win against the real one.
   */
  requestDhcp(attempts = 3, retryMs = 3_000): DhcpSession {
    const session = {
      outcome: null as DhcpSession['outcome'],
      lease: null as DhcpLease | null,
      done: false,
    };
    const xid = (Math.imul(hashString(this.id), 31) + this.nextId++ * 7919) >>> 0;
    let selected: DhcpMessage | null = null;
    const base = {
      app: 'dhcp' as const,
      xid,
      clientMac: this.mac,
      ciaddr: 0,
      yiaddr: 0,
      prefix: null,
      router: null,
      dns: null,
      leaseSeconds: null,
    };
    const finish = (outcome: NonNullable<DhcpSession['outcome']>): void => {
      session.outcome = outcome;
      session.done = true;
      this.udpWaiters.delete(DHCP_CLIENT_PORT);
    };
    this.udpWaiters.set(DHCP_CLIENT_PORT, (event) => {
      if (event.kind !== 'data' || event.data.app !== 'dhcp' || event.data.xid !== xid) return;
      const message = event.data;
      if (message.op === 'offer' && selected === null) {
        selected = message;
        this.broadcastFromNowhere({
          ...base,
          op: 'request',
          serverId: message.serverId,
          requestedIp: message.yiaddr,
        });
      } else if (
        message.op === 'ack' &&
        selected !== null &&
        message.serverId === selected.serverId
      ) {
        const lease: DhcpLease = {
          address: { address: message.yiaddr, prefix: message.prefix ?? 24 },
          router: message.router,
          dns: message.dns,
          server: message.serverId ?? event.packet.src,
          leaseSeconds: message.leaseSeconds ?? 86_400,
        };
        this.setAddress(lease.address);
        if (lease.router !== null && inSubnet(lease.router, lease.address)) {
          this.gatewayState = lease.router;
        }
        if (lease.dns !== null) this.dnsState = lease.dns;
        this.leaseState = lease;
        session.lease = lease;
        finish('bound');
      } else if (message.op === 'nak' && selected !== null) {
        finish('nak');
      }
    });
    const discover = (attempt: number): void => {
      if (session.done || selected !== null) return;
      if (attempt >= attempts) {
        finish('no-offer');
        return;
      }
      this.broadcastFromNowhere({ ...base, op: 'discover', serverId: null, requestedIp: null });
      this.ctx.schedule(retryMs, () => discover(attempt + 1));
    };
    discover(0);
    this.ctx.schedule(attempts * retryMs + 1_000, () => {
      if (!session.done) finish(selected === null ? 'no-offer' : 'nak');
    });
    return session;
  }

  /** dhclient -r: tells the server the address is free and unconfigures the interface. */
  releaseDhcp(): boolean {
    const lease = this.leaseState;
    const address = this.addressState;
    if (!lease || !address) return false;
    // Sent straight to the server's MAC (or broadcast if unknown): the address is about to go,
    // so there is no time to wait for ARP.
    const neighbour = this.lookupArp(lease.server);
    const payload: TransportPayload = {
      protocol: 'udp',
      srcPort: DHCP_CLIENT_PORT,
      dstPort: DHCP_SERVER_PORT,
      data: {
        app: 'dhcp',
        op: 'release',
        xid: this.nextId++,
        clientMac: this.mac,
        ciaddr: address.address,
        yiaddr: 0,
        serverId: lease.server,
        requestedIp: null,
        prefix: null,
        router: null,
        dns: null,
        leaseSeconds: null,
      },
    };
    this.ctx.transmit(HOST_PORT, {
      src: this.mac,
      dst: neighbour?.mac ?? BROADCAST_MAC,
      payload: { kind: 'ipv4', src: address.address, dst: lease.server, ttl: DEFAULT_TTL, payload },
    });
    // The release must leave before the address disappears.
    this.ctx.schedule(0, () => {
      if (lease.dns === this.dnsState) this.dnsState = null;
      this.setAddress(null);
    });
    return true;
  }

  /** Linux-style traceroute: UDP probes with growing TTL, one probe per hop. */
  traceroute(target: Ipv4, maxHops = 15, timeoutMs = 2_000): TracerouteSession {
    const session = {
      target,
      maxHops,
      hops: [] as TracerouteHop[],
      done: false,
      error: null as string | null,
    };
    if (this.addressState === null) {
      session.error = 'Network is unreachable';
      session.done = true;
      return session;
    }
    const probe = (ttl: number): void => {
      if (ttl > maxHops) {
        session.done = true;
        return;
      }
      const sentAt = this.ctx.now();
      const record = (hop: TracerouteHop, last: boolean): void => {
        session.hops.push(hop);
        if (last) session.done = true;
        else this.ctx.schedule(0, () => probe(ttl + 1));
      };
      const failure = this.udpExchange(
        target,
        TRACEROUTE_BASE_PORT + ttl - 1,
        { app: 'raw', text: '@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_' },
        timeoutMs,
        (event) => {
          const rttMs = this.ctx.now() - sentAt;
          if (event === null) {
            record({ ttl, from: null, rttMs: null, kind: 'timeout' }, false);
          } else if (event.kind === 'data') {
            record({ ttl, from: event.packet.src, rttMs, kind: 'destination' }, true);
          } else if (event.error.type === 'time-exceeded') {
            record({ ttl, from: event.from, rttMs, kind: 'router' }, false);
          } else if (event.error.code === 'port') {
            record({ ttl, from: event.from, rttMs, kind: 'destination' }, true);
          } else {
            record({ ttl, from: event.from, rttMs, kind: reasonOf(event.error) }, true);
          }
          return true;
        },
        () => record({ ttl, from: null, rttMs: null, kind: 'host-unreachable' }, true),
        ttl,
      );
      if (failure) {
        session.error = 'Network is unreachable';
        session.done = true;
      }
    };
    probe(1);
    return session;
  }

  private handleArp(arp: ArpPacket): void {
    const me = this.addressState?.address;
    if (me === undefined) return;

    if (arp.targetIp === me) {
      // Learn the sender if it is asking us, or if it answers something we asked or already know.
      const expected = this.pending.has(arp.senderIp) || this.arpCache.has(arp.senderIp);
      if (arp.op === 'request' || expected) this.learn(arp.senderIp, arp.senderMac);
      if (arp.op === 'request') {
        this.ctx.transmit(HOST_PORT, {
          src: this.mac,
          dst: arp.senderMac,
          payload: {
            kind: 'arp',
            op: 'reply',
            senderMac: this.mac,
            senderIp: me,
            targetMac: arp.senderMac,
            targetIp: arp.senderIp,
          },
        });
      }
    } else if (this.arpCache.has(arp.senderIp)) {
      // Overheard ARP (including gratuitous ARP) refreshes an existing entry. No authentication:
      // this is exactly what ARP spoofing abuses.
      this.learn(arp.senderIp, arp.senderMac);
    }
  }

  private handleIpv4(packet: Ipv4Packet): void {
    const me = this.addressState?.address;
    const broadcast = packet.dst === LIMITED_BROADCAST;
    if (!broadcast && (me === undefined || packet.dst !== me)) return;
    const payload = packet.payload;
    if (payload.protocol === 'icmp') {
      if (!broadcast) this.handleIcmp(packet, payload);
    } else if (payload.protocol === 'udp') {
      this.handleUdp(packet, payload, broadcast);
    } else if (!broadcast) {
      this.tcp.receive(packet.src, payload);
    }
  }

  private handleIcmp(packet: Ipv4Packet, icmp: IcmpMessage): void {
    if (icmp.type === 'echo-request') {
      this.sendIpv4(packet.src, {
        protocol: 'icmp',
        type: 'echo-reply',
        id: icmp.id,
        seq: icmp.seq,
      });
      return;
    }
    if (icmp.type === 'echo-reply') {
      const key = `${icmp.id}:${icmp.seq}`;
      const waiter = this.echoWaiters.get(key);
      if (waiter) {
        this.echoWaiters.delete(key);
        waiter({ kind: 'reply', packet });
      }
      return;
    }
    if (!isIcmpError(icmp)) return;
    // An ICMP error about something we sent: hand it to whoever is waiting for that exchange.
    const original = icmp.original.payload;
    if (original.protocol === 'icmp') {
      if (original.type !== 'echo-request') return;
      const key = `${original.id}:${original.seq}`;
      const waiter = this.echoWaiters.get(key);
      if (waiter) {
        this.echoWaiters.delete(key);
        waiter({ kind: 'error', from: packet.src, error: icmp });
      }
    } else if (original.protocol === 'udp') {
      this.udpWaiters.get(original.srcPort)?.({ kind: 'icmp', from: packet.src, error: icmp });
    } else {
      const outcome: TcpOutcome =
        icmp.type === 'dest-unreachable' && icmp.code === 'admin-prohibited'
          ? 'filtered'
          : 'unreachable';
      this.tcp.icmpError(original.srcPort, icmp.original.dst, original.dstPort, outcome);
    }
  }

  private handleUdp(packet: Ipv4Packet, datagram: UdpDatagram, broadcast: boolean): void {
    const service = this.udpServices.get(datagram.dstPort);
    const address = this.addressState;
    if (service && address) {
      const reply = service.handle(datagram.data, { from: packet.src, local: address });
      if (reply) {
        const payload: UdpDatagram = {
          protocol: 'udp',
          srcPort: datagram.dstPort,
          dstPort: datagram.srcPort,
          data: reply,
        };
        this.sendIpv4(service.broadcastReply ? LIMITED_BROADCAST : packet.src, payload);
      }
      return;
    }
    const waiter = this.udpWaiters.get(datagram.dstPort);
    if (waiter) {
      waiter({ kind: 'data', packet, data: datagram.data });
      return;
    }
    if (!broadcast && address) {
      // Nothing listens here: Linux answers with ICMP port unreachable.
      this.sendIpv4(packet.src, {
        protocol: 'icmp',
        type: 'dest-unreachable',
        code: 'port',
        original: packet,
      });
    }
  }

  /**
   * Sends one UDP datagram from a fresh port and waits for the answer (or an ICMP error).
   * `onEvent` returns false to keep waiting; it receives null on timeout.
   */
  private udpExchange(
    dst: Ipv4,
    dstPort: number,
    data: UdpPayload,
    timeoutMs: number,
    onEvent: (event: IcmpOrData | null) => boolean,
    onUnreachable: () => void,
    ttl = DEFAULT_TTL,
  ): SendFailure | null {
    const port = this.nextUdpPort;
    this.nextUdpPort = this.nextUdpPort >= 48_999 ? FIRST_UDP_CLIENT_PORT : this.nextUdpPort + 1;
    let settled = false;
    const settle = (event: IcmpOrData | null): void => {
      if (settled) return;
      if (!onEvent(event) && event !== null) return;
      settled = true;
      this.udpWaiters.delete(port);
    };
    this.udpWaiters.set(port, settle);
    const failure = this.sendIpv4(
      dst,
      { protocol: 'udp', srcPort: port, dstPort, data },
      () => {
        if (settled) return;
        settled = true;
        this.udpWaiters.delete(port);
        onUnreachable();
      },
      ttl,
    );
    if (failure) {
      this.udpWaiters.delete(port);
      return failure;
    }
    this.ctx.schedule(timeoutMs, () => settle(null));
    return null;
  }

  /** DHCP client messages: no address yet, so the source is 0.0.0.0 and everything is broadcast. */
  private broadcastFromNowhere(message: DhcpMessage): void {
    this.ctx.transmit(HOST_PORT, {
      src: this.mac,
      dst: BROADCAST_MAC,
      payload: {
        kind: 'ipv4',
        src: 0,
        dst: LIMITED_BROADCAST,
        ttl: DEFAULT_TTL,
        payload: {
          protocol: 'udp',
          srcPort: DHCP_CLIENT_PORT,
          dstPort: DHCP_SERVER_PORT,
          data: message,
        },
      },
    });
  }

  private lookupArp(ip: Ipv4): ArpEntry | undefined {
    const entry = this.arpCache.get(ip);
    if (entry && this.permanentArp.has(ip)) return entry;
    if (entry && this.ctx.now() - entry.updatedAt > this.arpCacheTtlMs) {
      this.arpCache.delete(ip);
      return undefined;
    }
    return entry;
  }

  private learn(ip: Ipv4, mac: Mac): void {
    if (ip === this.addressState?.address) return;
    if (this.permanentArp.has(ip)) return;
    this.arpCache.set(ip, { ip, mac, updatedAt: this.ctx.now() });
    const waiting = this.pending.get(ip);
    if (!waiting) return;
    this.pending.delete(ip);
    for (const packet of waiting.packets) {
      this.ctx.transmit(HOST_PORT, { src: this.mac, dst: mac, payload: packet });
    }
  }

  private queueForResolution(nextHop: Ipv4, packet: Ipv4Packet, onUnreachable?: () => void): void {
    const existing = this.pending.get(nextHop);
    if (existing) {
      if (existing.packets.length >= MAX_QUEUED_PER_NEIGHBOUR) existing.packets.shift();
      existing.packets.push(packet);
      if (onUnreachable) existing.failures.push(onUnreachable);
      return;
    }
    const resolution: PendingResolution = {
      packets: [packet],
      failures: onUnreachable ? [onUnreachable] : [],
      attempts: 0,
    };
    this.pending.set(nextHop, resolution);
    this.solicit(nextHop, resolution);
  }

  private solicit(ip: Ipv4, resolution: PendingResolution): void {
    if (this.pending.get(ip) !== resolution) return; // already resolved
    const me = this.addressState?.address;
    if (me === undefined || resolution.attempts >= this.arpRetries) {
      this.pending.delete(ip);
      for (const fail of resolution.failures) fail();
      return;
    }
    resolution.attempts++;
    this.ctx.transmit(HOST_PORT, {
      src: this.mac,
      dst: BROADCAST_MAC,
      payload: {
        kind: 'arp',
        op: 'request',
        senderMac: this.mac,
        senderIp: me,
        targetMac: ZERO_MAC,
        targetIp: ip,
      },
    });
    this.ctx.schedule(this.arpRetryMs, () => this.solicit(ip, resolution));
  }
}

export function reasonOf(error: IcmpError): IcmpErrorReason {
  if (error.type === 'time-exceeded') return 'ttl-exceeded';
  switch (error.code) {
    case 'admin-prohibited':
      return 'filtered';
    case 'port':
      return 'port-unreachable';
    case 'host':
      return 'host-unreachable';
    default:
      return 'net-unreachable';
  }
}

function positive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new SimError('invalid-argument', `${label} must be a positive number`);
  }
  return value;
}
