import { Ipv4, formatIpv4 } from '../addressing/ipv4';
import { BROADCAST_MAC, Mac } from '../addressing/mac';
import {
  ArpPacket,
  DhcpMessage,
  DnsMessage,
  EthernetFrame,
  IcmpError,
  IcmpMessage,
  Ipv4Packet,
  TcpSegment,
  UNREACHABLE_CODES,
  UdpDatagram,
  UdpPayload,
  UnreachableCode,
  WELL_KNOWN_PORTS,
  encodeUtf8,
  isIcmpError,
  tcpFlagsText,
} from '../packets';

/**
 * Wire format of simulated frames: real Ethernet II, ARP, IPv4, ICMP, UDP, TCP, DHCP and DNS layouts, with valid
 * checksums, so students read the same bytes Wireshark would show. The encoder and the field-by-
 * field inspector are built from one description, so the hex dump and the tree always agree.
 *
 * Simplifications: no preamble, FCS or minimum-size padding (captures on the sending host show none
 * either), and ping payloads are a fixed 56-byte pattern instead of a timestamp.
 */

export const ETHERTYPE_IPV4 = 0x0800;
export const ETHERTYPE_ARP = 0x0806;
export const IP_PROTOCOL_ICMP = 1;
export const IP_PROTOCOL_TCP = 6;
export const IP_PROTOCOL_UDP = 17;
export const PING_DATA_BYTES = 56;

export interface InspectedField {
  readonly name: string;
  readonly display: string;
  /** Byte range in the frame, end exclusive. */
  readonly start: number;
  readonly end: number;
}

export interface InspectedLayer {
  readonly name: string;
  readonly summary: string;
  readonly start: number;
  readonly end: number;
  readonly fields: readonly InspectedField[];
}

export interface InspectedFrame {
  readonly length: number;
  readonly bytes: readonly number[];
  readonly layers: readonly InspectedLayer[];
}

interface FieldDef {
  readonly name: string;
  readonly display: string;
  readonly bytes: readonly number[];
}

interface LayerDef {
  readonly name: string;
  readonly summary: string;
  readonly fields: readonly FieldDef[];
}

/** Encodes a frame as it would appear on the wire. */
export function encodeFrame(frame: EthernetFrame): Uint8Array {
  return Uint8Array.from(layersOf(frame).flatMap((l) => l.fields.flatMap((f) => f.bytes)));
}

/** Decodes a frame into Wireshark-style layers, each field mapped to its bytes. */
export function inspectFrame(frame: EthernetFrame): InspectedFrame {
  let offset = 0;
  const bytes: number[] = [];
  const layers = layersOf(frame).map((layer): InspectedLayer => {
    const start = offset;
    const fields = layer.fields.map((field): InspectedField => {
      const fieldStart = offset;
      offset += field.bytes.length;
      bytes.push(...field.bytes);
      return { name: field.name, display: field.display, start: fieldStart, end: offset };
    });
    return { name: layer.name, summary: layer.summary, start, end: offset, fields };
  });
  return { length: bytes.length, bytes, layers };
}

/** RFC 1071 Internet checksum: one's complement of the one's complement sum of 16-bit words. */
export function internetChecksum(data: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < data.length; i += 2) {
    sum += ((data[i] ?? 0) << 8) | (data[i + 1] ?? 0);
  }
  while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
  return ~sum & 0xffff;
}

/** Fixed ping payload: a counting pattern 0x00, 0x01, ... */
export function pingData(): number[] {
  return Array.from({ length: PING_DATA_BYTES }, (_, i) => i & 0xff);
}

function layersOf(frame: EthernetFrame): LayerDef[] {
  const payload = frame.payload;
  const ethertype = payload.kind === 'arp' ? ETHERTYPE_ARP : ETHERTYPE_IPV4;
  const ethernet: LayerDef = {
    name: 'Ethernet II',
    summary: `Src: ${frame.src}, Dst: ${frame.dst}`,
    fields: [
      macField('Destination', frame.dst),
      macField('Source', frame.src),
      {
        name: 'Type',
        display: `${payload.kind === 'arp' ? 'ARP' : 'IPv4'} (${hex16(ethertype)})`,
        bytes: u16(ethertype),
      },
    ],
  };
  if (payload.kind === 'arp') return [ethernet, arpLayer(payload)];
  return [ethernet, ...ipv4Layers(payload)];
}

function arpLayer(p: ArpPacket): LayerDef {
  const op = p.op === 'request' ? 1 : 2;
  return {
    name: 'Address Resolution Protocol',
    summary: p.op,
    fields: [
      { name: 'Hardware type', display: 'Ethernet (1)', bytes: u16(1) },
      {
        name: 'Protocol type',
        display: `IPv4 (${hex16(ETHERTYPE_IPV4)})`,
        bytes: u16(ETHERTYPE_IPV4),
      },
      { name: 'Hardware size', display: '6', bytes: [6] },
      { name: 'Protocol size', display: '4', bytes: [4] },
      { name: 'Opcode', display: `${p.op} (${op})`, bytes: u16(op) },
      macField('Sender MAC address', p.senderMac),
      ipField('Sender IP address', p.senderIp),
      macField('Target MAC address', p.targetMac),
      ipField('Target IP address', p.targetIp),
    ],
  };
}

function ipv4Layers(p: Ipv4Packet): LayerDef[] {
  const upper = transportLayers(p);
  const payloadLength = upper.reduce((sum, layer) => sum + layerLength(layer), 0);
  return [
    {
      name: 'Internet Protocol Version 4',
      summary: `Src: ${formatIpv4(p.src)}, Dst: ${formatIpv4(p.dst)}`,
      fields: ipv4HeaderFields(p, payloadLength),
    },
    ...upper,
  ];
}

function ipv4HeaderFields(p: Ipv4Packet, payloadLength: number): FieldDef[] {
  const totalLength = 20 + payloadLength;
  const identification = identificationOf(p);
  const protocol = PROTOCOL_NUMBERS[p.payload.protocol];
  const fields: FieldDef[] = [
    { name: 'Version / Header length', display: '4 / 20 bytes (5)', bytes: [0x45] },
    { name: 'Differentiated services', display: '0x00', bytes: [0x00] },
    { name: 'Total length', display: String(totalLength), bytes: u16(totalLength) },
    {
      name: 'Identification',
      display: `${hex16(identification)} (${identification})`,
      bytes: u16(identification),
    },
    { name: 'Flags / Fragment offset', display: "0x2, Don't fragment / 0", bytes: u16(0x4000) },
    { name: 'Time to live', display: String(p.ttl), bytes: [p.ttl & 0xff] },
    {
      name: 'Protocol',
      display: `${p.payload.protocol.toUpperCase()} (${protocol})`,
      bytes: [protocol],
    },
    { name: 'Header checksum', display: '', bytes: [0, 0] },
    ipField('Source address', p.src),
    ipField('Destination address', p.dst),
  ];
  const checksum = internetChecksum(fields.flatMap((f) => f.bytes));
  fields[7] = {
    name: 'Header checksum',
    display: `${hex16(checksum)} [correct]`,
    bytes: u16(checksum),
  };
  return fields;
}

const PROTOCOL_NUMBERS: Readonly<Record<'icmp' | 'tcp' | 'udp', number>> = {
  icmp: IP_PROTOCOL_ICMP,
  tcp: IP_PROTOCOL_TCP,
  udp: IP_PROTOCOL_UDP,
};

function identificationOf(p: Ipv4Packet): number {
  const t = p.payload;
  if (t.protocol === 'icmp') {
    return t.type === 'echo-request' || t.type === 'echo-reply' ? t.seq & 0xffff : 0;
  }
  if (t.protocol === 'tcp') return t.seq & 0xffff;
  return (t.srcPort ^ t.dstPort) & 0xffff;
}

function transportLayers(p: Ipv4Packet): LayerDef[] {
  const t = p.payload;
  if (t.protocol === 'icmp') return [icmpLayer(t)];
  if (t.protocol === 'udp') return udpLayers(p, t);
  return tcpLayers(p, t);
}

function icmpLayer(m: IcmpMessage): LayerDef {
  if (isIcmpError(m)) return icmpErrorLayer(m);
  const type = m.type === 'echo-request' ? 8 : 0;
  const data = pingData();
  const header = [type, 0, 0, 0, ...u16(m.id), ...u16(m.seq)];
  const checksum = internetChecksum([...header, ...data]);
  const label = m.type === 'echo-request' ? 'Echo (ping) request' : 'Echo (ping) reply';
  return {
    name: 'Internet Control Message Protocol',
    summary: label,
    fields: [
      { name: 'Type', display: `${type} (${label})`, bytes: [type] },
      { name: 'Code', display: '0', bytes: [0] },
      { name: 'Checksum', display: `${hex16(checksum)} [correct]`, bytes: u16(checksum) },
      { name: 'Identifier', display: `${m.id} (${hex16(m.id)})`, bytes: u16(m.id) },
      { name: 'Sequence number', display: `${m.seq} (${hex16(m.seq)})`, bytes: u16(m.seq) },
      { name: 'Data', display: `${data.length} bytes`, bytes: data },
    ],
  };
}

const UNREACHABLE_LABELS: Readonly<Record<UnreachableCode, string>> = {
  net: 'Network unreachable',
  host: 'Host unreachable',
  port: 'Port unreachable',
  'admin-prohibited': 'Communication administratively filtered',
};

/** ICMP errors quote the offending packet's IP header and the first 8 bytes after it. */
function icmpErrorLayer(m: IcmpError): LayerDef {
  const type = m.type === 'time-exceeded' ? 11 : 3;
  const code = m.type === 'time-exceeded' || m.code === null ? 0 : UNREACHABLE_CODES[m.code];
  const label =
    m.type === 'time-exceeded'
      ? 'Time-to-live exceeded in transit'
      : UNREACHABLE_LABELS[m.code ?? 'net'];
  const inner = transportLayers(m.original);
  const innerBytes = inner.flatMap((l) => l.fields.flatMap((f) => f.bytes));
  const quotedHeader = ipv4HeaderFields(
    m.original,
    inner.reduce((sum, layer) => sum + layerLength(layer), 0),
  ).flatMap((f) => f.bytes);
  const quotedData = innerBytes.slice(0, 8);
  const checksum = internetChecksum([type, code, 0, 0, 0, 0, 0, 0, ...quotedHeader, ...quotedData]);
  return {
    name: 'Internet Control Message Protocol',
    summary: label,
    fields: [
      {
        name: 'Type',
        display: `${type} (${m.type === 'time-exceeded' ? 'Time exceeded' : 'Destination unreachable'})`,
        bytes: [type],
      },
      { name: 'Code', display: `${code} (${label})`, bytes: [code] },
      { name: 'Checksum', display: `${hex16(checksum)} [correct]`, bytes: u16(checksum) },
      { name: 'Unused', display: '00000000', bytes: [0, 0, 0, 0] },
      {
        name: 'Quoted IP header',
        display: `${formatIpv4(m.original.src)} → ${formatIpv4(m.original.dst)}, ${m.original.payload.protocol.toUpperCase()}, TTL ${m.original.ttl}`,
        bytes: quotedHeader,
      },
      { name: 'Quoted data (first 8 bytes)', display: hexString(quotedData), bytes: quotedData },
    ],
  };
}

function udpLayers(p: Ipv4Packet, d: UdpDatagram): LayerDef[] {
  const app = udpAppLayer(d.data);
  const data = app.fields.flatMap((f) => f.bytes);
  const length = 8 + data.length;
  const checksum = transportChecksum(p, IP_PROTOCOL_UDP, [
    ...u16(d.srcPort),
    ...u16(d.dstPort),
    ...u16(length),
    0,
    0,
    ...data,
  ]);
  return [
    {
      name: 'User Datagram Protocol',
      summary: `Src Port: ${d.srcPort}, Dst Port: ${d.dstPort}`,
      fields: [
        { name: 'Source port', display: portDisplay(d.srcPort), bytes: u16(d.srcPort) },
        { name: 'Destination port', display: portDisplay(d.dstPort), bytes: u16(d.dstPort) },
        { name: 'Length', display: String(length), bytes: u16(length) },
        { name: 'Checksum', display: `${hex16(checksum)} [correct]`, bytes: u16(checksum) },
      ],
    },
    app,
  ];
}

function udpAppLayer(data: UdpPayload): LayerDef {
  if (data.app === 'dhcp') return dhcpLayer(data);
  if (data.app === 'dns') return dnsLayer(data);
  const bytes = utf8(data.text);
  return {
    name: 'Data',
    summary: `${bytes.length} bytes`,
    fields: [{ name: 'Data', display: data.text, bytes }],
  };
}

const DHCP_TYPES: Readonly<Record<DhcpMessage['op'], number>> = {
  discover: 1,
  offer: 2,
  request: 3,
  ack: 5,
  nak: 6,
  release: 7,
};

function dhcpLayer(m: DhcpMessage): LayerDef {
  const fromClient = m.op === 'discover' || m.op === 'request' || m.op === 'release';
  const broadcastFlag = fromClient && m.op !== 'release' ? 0x8000 : 0;
  const options: FieldDef[] = [
    option(53, 'DHCP Message Type', `${capitalize(m.op)} (${DHCP_TYPES[m.op]})`, [
      DHCP_TYPES[m.op],
    ]),
  ];
  if (m.requestedIp !== null) {
    options.push(
      option(50, 'Requested IP Address', formatIpv4(m.requestedIp), ipBytes(m.requestedIp)),
    );
  }
  if (m.serverId !== null) {
    options.push(option(54, 'DHCP Server Identifier', formatIpv4(m.serverId), ipBytes(m.serverId)));
  }
  if (m.leaseSeconds !== null) {
    options.push(option(51, 'IP Address Lease Time', `${m.leaseSeconds} s`, u32(m.leaseSeconds)));
  }
  if (m.prefix !== null) {
    const mask = m.prefix === 0 ? 0 : (0xffffffff << (32 - m.prefix)) >>> 0;
    options.push(option(1, 'Subnet Mask', formatIpv4(mask), ipBytes(mask)));
  }
  if (m.router !== null) {
    options.push(option(3, 'Router', formatIpv4(m.router), ipBytes(m.router)));
  }
  if (m.dns !== null) {
    options.push(option(6, 'Domain Name Server', formatIpv4(m.dns), ipBytes(m.dns)));
  }
  options.push({ name: 'Option: (255) End', display: 'End', bytes: [255] });
  const macBytes = m.clientMac.split(':').map((part) => parseInt(part, 16));
  return {
    name: 'Dynamic Host Configuration Protocol',
    summary: capitalize(m.op),
    fields: [
      {
        name: 'Message type',
        display: fromClient ? 'Boot Request (1)' : 'Boot Reply (2)',
        bytes: [fromClient ? 1 : 2],
      },
      { name: 'Hardware type', display: 'Ethernet (0x01)', bytes: [1] },
      { name: 'Hardware address length', display: '6', bytes: [6] },
      { name: 'Hops', display: '0', bytes: [0] },
      { name: 'Transaction ID', display: hex32(m.xid), bytes: u32(m.xid) },
      { name: 'Seconds elapsed', display: '0', bytes: u16(0) },
      {
        name: 'Bootp flags',
        display: broadcastFlag ? '0x8000 (Broadcast)' : '0x0000 (Unicast)',
        bytes: u16(broadcastFlag),
      },
      ipField('Client IP address', m.ciaddr),
      ipField('Your (client) IP address', m.yiaddr),
      ipField('Next server IP address', 0),
      ipField('Relay agent IP address', 0),
      {
        name: 'Client MAC address',
        display: m.clientMac,
        bytes: [...macBytes, ...new Array<number>(10).fill(0)],
      },
      {
        name: 'Server host name / Boot file name',
        display: 'not given',
        bytes: new Array<number>(192).fill(0),
      },
      { name: 'Magic cookie', display: 'DHCP', bytes: [0x63, 0x82, 0x53, 0x63] },
      ...options,
    ],
  };
}

const DNS_RCODES: Readonly<Record<DnsMessage['rcode'], number>> = {
  noerror: 0,
  nxdomain: 3,
  refused: 5,
};

const DNS_RCODE_TEXT: Readonly<Record<DnsMessage['rcode'], string>> = {
  noerror: 'No error',
  nxdomain: 'No such name',
  refused: 'Refused',
};

function dnsLayer(m: DnsMessage): LayerDef {
  const flags = m.response ? 0x8180 | DNS_RCODES[m.rcode] : 0x0100;
  const question = [...encodeName(m.name), ...u16(1), ...u16(1)];
  const fields: FieldDef[] = [
    { name: 'Transaction ID', display: hex16(m.id), bytes: u16(m.id) },
    {
      name: 'Flags',
      display: `${hex16(flags)} ${m.response ? `Standard query response, ${DNS_RCODE_TEXT[m.rcode]}` : 'Standard query'}`,
      bytes: u16(flags),
    },
    { name: 'Questions', display: '1', bytes: u16(1) },
    { name: 'Answer RRs', display: String(m.answers.length), bytes: u16(m.answers.length) },
    { name: 'Authority RRs', display: '0', bytes: u16(0) },
    { name: 'Additional RRs', display: '0', bytes: u16(0) },
    { name: 'Query', display: `${m.name}: type A, class IN`, bytes: question },
    ...m.answers.map((a): FieldDef => ({
      name: 'Answer',
      display: `${a.name}: type A, class IN, addr ${formatIpv4(a.ip)}, ttl ${a.ttl}`,
      bytes: [0xc0, 0x0c, ...u16(1), ...u16(1), ...u32(a.ttl), ...u16(4), ...ipBytes(a.ip)],
    })),
  ];
  return {
    name: 'Domain Name System',
    summary: `${m.response ? 'response' : 'query'} ${hex16(m.id)} A ${m.name}`,
    fields,
  };
}

const TCP_FLAG_BITS = { fin: 0x01, syn: 0x02, rst: 0x04, psh: 0x08, ack: 0x10 } as const;
export const TCP_WINDOW = 64_240;

function tcpLayers(p: Ipv4Packet, s: TcpSegment): LayerDef[] {
  const data = utf8(s.data);
  const flagByte = (Object.keys(TCP_FLAG_BITS) as (keyof typeof TCP_FLAG_BITS)[]).reduce(
    (bits, name) => (s.flags[name] ? bits | TCP_FLAG_BITS[name] : bits),
    0,
  );
  const header = [
    ...u16(s.srcPort),
    ...u16(s.dstPort),
    ...u32(s.seq),
    ...u32(s.ack),
    0x50,
    flagByte,
    ...u16(TCP_WINDOW),
    0,
    0,
    0,
    0,
  ];
  const checksum = transportChecksum(p, IP_PROTOCOL_TCP, [...header, ...data]);
  const layers: LayerDef[] = [
    {
      name: 'Transmission Control Protocol',
      summary: `Src Port: ${s.srcPort}, Dst Port: ${s.dstPort}, Seq: ${s.seq}, Len: ${data.length}`,
      fields: [
        { name: 'Source port', display: portDisplay(s.srcPort), bytes: u16(s.srcPort) },
        { name: 'Destination port', display: portDisplay(s.dstPort), bytes: u16(s.dstPort) },
        { name: 'Sequence number', display: String(s.seq), bytes: u32(s.seq) },
        { name: 'Acknowledgment number', display: String(s.ack), bytes: u32(s.ack) },
        { name: 'Header length', display: '20 bytes (5)', bytes: [0x50] },
        {
          name: 'Flags',
          display: `0x${flagByte.toString(16).padStart(3, '0')} (${tcpFlagsText(s.flags)})`,
          bytes: [flagByte],
        },
        { name: 'Window', display: String(TCP_WINDOW), bytes: u16(TCP_WINDOW) },
        { name: 'Checksum', display: `${hex16(checksum)} [correct]`, bytes: u16(checksum) },
        { name: 'Urgent pointer', display: '0', bytes: [0, 0] },
      ],
    },
  ];
  if (data.length === 0) return layers;
  const isHttp =
    (s.srcPort === 80 || s.dstPort === 80) && /^(GET|POST|HEAD|PUT|DELETE|HTTP\/)/.test(s.data);
  if (isHttp) {
    const lines = s.data.split(/(?<=\r\n)/);
    let inBody = false;
    layers.push({
      name: 'Hypertext Transfer Protocol',
      summary: (lines[0] ?? '').trim(),
      fields: lines.map((line, i): FieldDef => {
        const name =
          i === 0
            ? 'Request/status line'
            : inBody
              ? 'Body'
              : line === '\r\n'
                ? 'End of headers'
                : 'Header';
        if (line === '\r\n') inBody = true;
        return { name, display: line.replace(/\r\n$/, '\\r\\n'), bytes: utf8(line) };
      }),
    });
  } else {
    layers.push({
      name: 'Data',
      summary: `${data.length} bytes`,
      fields: [{ name: 'Data', display: s.data.replace(/\r\n/g, '\\r\\n'), bytes: data }],
    });
  }
  return layers;
}

/** TCP and UDP checksums cover a pseudo-header with the IP addresses, so NAT must rewrite them. */
function transportChecksum(p: Ipv4Packet, protocol: number, segment: readonly number[]): number {
  const pseudo = [...ipBytes(p.src), ...ipBytes(p.dst), 0, protocol, ...u16(segment.length)];
  const sum = internetChecksum([...pseudo, ...segment]);
  return protocol === IP_PROTOCOL_UDP && sum === 0 ? 0xffff : sum;
}

function option(code: number, name: string, display: string, value: readonly number[]): FieldDef {
  return { name: `Option: (${code}) ${name}`, display, bytes: [code, value.length, ...value] };
}

function encodeName(name: string): number[] {
  const bytes: number[] = [];
  for (const label of name.split('.').filter(Boolean)) {
    const encoded = utf8(label).slice(0, 63);
    bytes.push(encoded.length, ...encoded);
  }
  bytes.push(0);
  return bytes;
}

function layerLength(layer: LayerDef): number {
  return layer.fields.reduce((sum, f) => sum + f.bytes.length, 0);
}

function portDisplay(port: number): string {
  const name = WELL_KNOWN_PORTS[port];
  return name ? `${port} (${name})` : String(port);
}

function capitalize(text: string): string {
  return `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;
}

function utf8(text: string): number[] {
  return encodeUtf8(text);
}

function ipBytes(ip: Ipv4): number[] {
  return [ip >>> 24, (ip >>> 16) & 0xff, (ip >>> 8) & 0xff, ip & 0xff];
}

function u32(value: number): number[] {
  return [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
}

function hex32(value: number): string {
  return `0x${(value >>> 0).toString(16).padStart(8, '0')}`;
}

function hexString(bytes: readonly number[]): string {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function macField(name: string, mac: Mac): FieldDef {
  const display = mac === BROADCAST_MAC ? `Broadcast (${mac})` : mac;
  return { name, display, bytes: mac.split(':').map((part) => parseInt(part, 16)) };
}

function ipField(name: string, ip: Ipv4): FieldDef {
  return {
    name,
    display: formatIpv4(ip),
    bytes: [ip >>> 24, (ip >>> 16) & 0xff, (ip >>> 8) & 0xff, ip & 0xff],
  };
}

function u16(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function hex16(value: number): string {
  return `0x${value.toString(16).padStart(4, '0')}`;
}
