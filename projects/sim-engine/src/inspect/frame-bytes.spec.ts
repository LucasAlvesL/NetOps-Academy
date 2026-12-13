import { describe, expect, it } from 'vitest';
import { parseIpv4 } from '../addressing/ipv4';
import { BROADCAST_MAC, ZERO_MAC, parseMac } from '../addressing/mac';
import { EthernetFrame } from '../packets';
import { encodeFrame, inspectFrame, internetChecksum } from './frame-bytes';

const pc1 = parseMac('02:00:00:00:00:01');
const pc2 = parseMac('02:00:00:00:00:02');

const arpRequest: EthernetFrame = {
  src: pc1,
  dst: BROADCAST_MAC,
  payload: {
    kind: 'arp',
    op: 'request',
    senderMac: pc1,
    senderIp: parseIpv4('10.0.0.10'),
    targetMac: ZERO_MAC,
    targetIp: parseIpv4('10.0.0.20'),
  },
};

const echoRequest: EthernetFrame = {
  src: pc1,
  dst: pc2,
  payload: {
    kind: 'ipv4',
    src: parseIpv4('10.0.0.10'),
    dst: parseIpv4('10.0.0.20'),
    ttl: 64,
    payload: { protocol: 'icmp', type: 'echo-request', id: 0x1234, seq: 1 },
  },
};

const hex = (bytes: Iterable<number>): string =>
  [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (text: string): number[] =>
  (text.match(/../g) ?? []).map((pair) => parseInt(pair, 16));

describe('internetChecksum', () => {
  it('matches the classic IPv4 header example', () => {
    expect(internetChecksum(fromHex('450000730000400040110000c0a80001c0a800c7'))).toBe(0xb861);
  });

  it('yields zero when run over data that includes its own checksum', () => {
    const bytes = [...encodeFrame(echoRequest)];
    expect(internetChecksum(bytes.slice(14, 34))).toBe(0);
    expect(internetChecksum(bytes.slice(34))).toBe(0);
  });

  it('pads an odd final byte with zero', () => {
    expect(internetChecksum([0x01])).toBe(~0x0100 & 0xffff);
  });
});

describe('encodeFrame', () => {
  it('encodes an ARP request as 42 bytes of standard ARP', () => {
    const bytes = encodeFrame(arpRequest);
    expect(bytes.length).toBe(42);
    expect(hex(bytes)).toBe(
      [
        'ffffffffffff', // destination: broadcast
        '020000000001', // source
        '0806', // EtherType ARP
        '0001', // hardware type Ethernet
        '0800', // protocol type IPv4
        '06', // hardware size
        '04', // protocol size
        '0001', // opcode request
        '020000000001', // sender MAC
        '0a00000a', // sender IP 10.0.0.10
        '000000000000', // target MAC unknown
        '0a000014', // target IP 10.0.0.20
      ].join(''),
    );
  });

  it('encodes a ping as Ethernet + 20-byte IPv4 + 64-byte ICMP (the "84 bytes" ping reports)', () => {
    const bytes = encodeFrame(echoRequest);
    expect(bytes.length).toBe(14 + 84);
    expect(hex(bytes.slice(12, 14))).toBe('0800');
    // version/IHL, DSCP, total length 84, id 1, DF, TTL 64, protocol ICMP
    expect(hex(bytes.slice(14, 24))).toBe('4500' + '0054' + '0001' + '4000' + '40' + '01');
    expect(hex(bytes.slice(26, 34))).toBe('0a00000a' + '0a000014');
    // ICMP type 8, code 0, (checksum), id 0x1234, seq 1
    expect(hex(bytes.slice(34, 36))).toBe('0800');
    expect(hex(bytes.slice(38, 42))).toBe('12340001');
  });
});

describe('inspectFrame', () => {
  it('maps every field to the bytes it occupies, with no gaps', () => {
    const inspected = inspectFrame(echoRequest);
    expect(inspected.bytes).toEqual([...encodeFrame(echoRequest)]);
    expect(inspected.layers.map((l) => l.name)).toEqual([
      'Ethernet II',
      'Internet Protocol Version 4',
      'Internet Control Message Protocol',
    ]);
    let expected = 0;
    for (const layer of inspected.layers) {
      expect(layer.start).toBe(expected);
      for (const field of layer.fields) {
        expect(field.start).toBe(expected);
        expected = field.end;
      }
      expect(layer.end).toBe(expected);
    }
    expect(expected).toBe(inspected.length);
  });

  it('shows human-readable values', () => {
    const arp = inspectFrame(arpRequest);
    const fields = new Map(arp.layers.flatMap((l) => l.fields).map((f) => [f.name, f.display]));
    expect(fields.get('Destination')).toBe('Broadcast (ff:ff:ff:ff:ff:ff)');
    expect(fields.get('Type')).toBe('ARP (0x0806)');
    expect(fields.get('Opcode')).toBe('request (1)');
    expect(fields.get('Target IP address')).toBe('10.0.0.20');

    const ip = inspectFrame(echoRequest).layers[1];
    expect(ip?.fields.find((f) => f.name === 'Header checksum')?.display).toMatch(
      /^0x[0-9a-f]{4} \[correct\]$/,
    );
    expect(ip?.fields.find((f) => f.name === 'Time to live')?.display).toBe('64');
  });
});
