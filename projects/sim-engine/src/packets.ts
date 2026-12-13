import { Ipv4, formatIpv4 } from './addressing/ipv4';
import { Mac } from './addressing/mac';

/**
 * Packet models. Every packet is an immutable value: devices never modify a frame,
 * they build a new one. A switch forwards the very same object it received.
 */
export type IcmpEchoType = 'echo-request' | 'echo-reply';

export interface IcmpEcho {
  readonly protocol: 'icmp';
  readonly type: IcmpEchoType;
  readonly id: number;
  readonly seq: number;
}

/** ICMP destination-unreachable codes used by the simulator (RFC 792 / RFC 1812). */
export type UnreachableCode = 'net' | 'host' | 'port' | 'admin-prohibited';

export const UNREACHABLE_CODES: Readonly<Record<UnreachableCode, number>> = {
  net: 0,
  host: 1,
  port: 3,
  'admin-prohibited': 13,
};

export interface IcmpError {
  readonly protocol: 'icmp';
  readonly type: 'dest-unreachable' | 'time-exceeded';
  /** Set for dest-unreachable; time-exceeded always uses code 0 (TTL exceeded in transit). */
  readonly code: UnreachableCode | null;
  /** The packet that caused the error. Real ICMP quotes its IP header and first 8 payload bytes. */
  readonly original: Ipv4Packet;
}

export type IcmpMessage = IcmpEcho | IcmpError;

export function isIcmpError(m: IcmpMessage): m is IcmpError {
  return m.type === 'dest-unreachable' || m.type === 'time-exceeded';
}

export type DhcpOp = 'discover' | 'offer' | 'request' | 'ack' | 'nak' | 'release';

export interface DhcpMessage {
  readonly app: 'dhcp';
  readonly op: DhcpOp;
  readonly xid: number;
  readonly clientMac: Mac;
  /** Client's current address (release), else 0. */
  readonly ciaddr: Ipv4;
  /** Address offered or assigned by the server, else 0. */
  readonly yiaddr: Ipv4;
  readonly serverId: Ipv4 | null;
  readonly requestedIp: Ipv4 | null;
  readonly prefix: number | null;
  readonly router: Ipv4 | null;
  readonly dns: Ipv4 | null;
  readonly leaseSeconds: number | null;
}

export type DnsRcode = 'noerror' | 'nxdomain' | 'refused';

export interface DnsAnswer {
  readonly name: string;
  readonly ip: Ipv4;
  readonly ttl: number;
}

/** An A-record query or response (the only record type the simulator resolves). */
export interface DnsMessage {
  readonly app: 'dns';
  readonly id: number;
  readonly response: boolean;
  readonly name: string;
  readonly rcode: DnsRcode;
  readonly answers: readonly DnsAnswer[];
}

/** Opaque application bytes, e.g. a traceroute probe. */
export interface RawData {
  readonly app: 'raw';
  readonly text: string;
}

export type UdpPayload = DhcpMessage | DnsMessage | RawData;

export interface UdpDatagram {
  readonly protocol: 'udp';
  readonly srcPort: number;
  readonly dstPort: number;
  readonly data: UdpPayload;
}

export interface TcpFlags {
  readonly syn?: boolean;
  readonly ack?: boolean;
  readonly fin?: boolean;
  readonly rst?: boolean;
  readonly psh?: boolean;
}

export interface TcpSegment {
  readonly protocol: 'tcp';
  readonly srcPort: number;
  readonly dstPort: number;
  readonly seq: number;
  readonly ack: number;
  readonly flags: TcpFlags;
  /** Application data as text (HTTP, banners). Empty for pure control segments. */
  readonly data: string;
}

export type TransportPayload = IcmpMessage | UdpDatagram | TcpSegment;

export interface Ipv4Packet {
  readonly kind: 'ipv4';
  readonly src: Ipv4;
  readonly dst: Ipv4;
  readonly ttl: number;
  readonly payload: TransportPayload;
}

export interface ArpPacket {
  readonly kind: 'arp';
  readonly op: 'request' | 'reply';
  readonly senderMac: Mac;
  readonly senderIp: Ipv4;
  readonly targetMac: Mac;
  readonly targetIp: Ipv4;
}

export type EtherPayload = ArpPacket | Ipv4Packet;

export interface EthernetFrame {
  readonly src: Mac;
  readonly dst: Mac;
  readonly payload: EtherPayload;
}

export const DEFAULT_TTL = 64;
export const LIMITED_BROADCAST: Ipv4 = 0xffffffff;
export const DHCP_SERVER_PORT = 67;
export const DHCP_CLIENT_PORT = 68;
export const DNS_PORT = 53;

/** Well-known service names, as /etc/services and IOS ACLs know them. */
export const WELL_KNOWN_PORTS: Readonly<Record<number, string>> = {
  20: 'ftp-data',
  21: 'ftp',
  22: 'ssh',
  23: 'telnet',
  25: 'smtp',
  53: 'domain',
  67: 'bootps',
  68: 'bootpc',
  80: 'http',
  110: 'pop3',
  143: 'imap',
  443: 'https',
  445: 'microsoft-ds',
  3306: 'mysql',
  3389: 'ms-wbt-server',
};

/** The port-like identifier NAT and sockets key on: ports for TCP/UDP, the echo id for ping. */
export function flowPorts(packet: Ipv4Packet): { src: number; dst: number } | null {
  const p = packet.payload;
  if (p.protocol === 'icmp')
    return p.type === 'echo-request' || p.type === 'echo-reply' ? { src: p.id, dst: p.id } : null;
  return { src: p.srcPort, dst: p.dstPort };
}

export function tcpFlagsText(flags: TcpFlags): string {
  const names: string[] = [];
  if (flags.syn) names.push('SYN');
  if (flags.fin) names.push('FIN');
  if (flags.rst) names.push('RST');
  if (flags.psh) names.push('PSH');
  if (flags.ack) names.push('ACK');
  return names.join(', ');
}

/** One-line, tcpdump-style summary used by captures and the packet inspector. */
export function describeFrame(frame: EthernetFrame): string {
  const p = frame.payload;
  if (p.kind === 'arp') {
    return p.op === 'request'
      ? `ARP, Request who-has ${formatIpv4(p.targetIp)} tell ${formatIpv4(p.senderIp)}`
      : `ARP, Reply ${formatIpv4(p.senderIp)} is-at ${p.senderMac}`;
  }
  return `IP ${describePacket(p)}`;
}

export function describePacket(p: Ipv4Packet): string {
  const t = p.payload;
  const src = formatIpv4(p.src);
  const dst = formatIpv4(p.dst);
  if (t.protocol === 'icmp') return `${src} > ${dst}: ICMP ${describeIcmp(t)}, ttl ${p.ttl}`;
  if (t.protocol === 'tcp') {
    return `${src}.${t.srcPort} > ${dst}.${t.dstPort}: Flags [${tcpFlagsText(t.flags)}], seq ${t.seq}, ack ${t.ack}, length ${utf8Length(t.data)}`;
  }
  return `${src}.${t.srcPort} > ${dst}.${t.dstPort}: UDP, ${describeUdpPayload(t.data)}`;
}

export function describeIcmp(m: IcmpMessage): string {
  if (!isIcmpError(m)) {
    return `echo ${m.type === 'echo-request' ? 'request' : 'reply'}, id ${m.id}, seq ${m.seq}`;
  }
  if (m.type === 'time-exceeded') return 'time exceeded in-transit';
  const o = m.original;
  const ports = flowPorts(o);
  switch (m.code) {
    case 'port':
      return `${formatIpv4(o.dst)} ${o.payload.protocol} port ${ports?.dst ?? 0} unreachable`;
    case 'admin-prohibited':
      return `host ${formatIpv4(o.dst)} unreachable - admin prohibited filter`;
    case 'host':
      return `host ${formatIpv4(o.dst)} unreachable`;
    default:
      return `net ${formatIpv4(o.dst)} unreachable`;
  }
}

export function describeUdpPayload(data: UdpPayload): string {
  if (data.app === 'dhcp') {
    return `DHCP ${data.op[0]?.toUpperCase()}${data.op.slice(1)} - Transaction ID 0x${data.xid.toString(16).padStart(8, '0')}`;
  }
  if (data.app === 'dns') {
    if (!data.response) return `DNS query 0x${hex4(data.id)} A ${data.name}`;
    if (data.rcode !== 'noerror')
      return `DNS response 0x${hex4(data.id)} ${data.rcode.toUpperCase()} A ${data.name}`;
    return `DNS response 0x${hex4(data.id)} A ${data.name}${data.answers.map((a) => ` A ${formatIpv4(a.ip)}`).join('')}`;
  }
  return `length ${utf8Length(data.text)}`;
}

export function utf8Length(text: string): number {
  return encodeUtf8(text).length;
}

function hex4(value: number): string {
  return value.toString(16).padStart(4, '0');
}

/** UTF-8 bytes of a string (the engine runs without DOM typings, so no TextEncoder). */
export function encodeUtf8(text: string): number[] {
  const bytes: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000)
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63),
      );
  }
  return bytes;
}
