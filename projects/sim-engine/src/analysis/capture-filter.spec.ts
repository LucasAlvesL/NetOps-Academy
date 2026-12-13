import { describe, expect, it } from 'vitest';
import { parseMac } from '../addressing/mac';
import { EthernetFrame } from '../packets';
import { ip } from '../testing/lan';
import { compileFilter } from './capture-filter';

const MAC = parseMac('02:00:00:00:00:01');

function tcp(src: string, sport: number, dst: string, dport: number): EthernetFrame {
  return {
    src: MAC,
    dst: MAC,
    payload: {
      kind: 'ipv4',
      src: ip(src),
      dst: ip(dst),
      ttl: 64,
      payload: {
        protocol: 'tcp',
        srcPort: sport,
        dstPort: dport,
        seq: 0,
        ack: 0,
        flags: { syn: true },
        data: '',
      },
    },
  };
}

const ARP: EthernetFrame = {
  src: MAC,
  dst: MAC,
  payload: {
    kind: 'arp',
    op: 'reply',
    senderMac: MAC,
    senderIp: ip('10.0.0.1'),
    targetMac: MAC,
    targetIp: ip('10.0.0.10'),
  },
};
const SSH = tcp('10.0.0.66', 40000, '10.0.0.5', 22);
const WEB = tcp('10.0.0.10', 40001, '10.0.0.80', 80);

const matches = (filter: string, frame: EthernetFrame): boolean => compileFilter(filter)(frame);

describe('compileFilter', () => {
  it('matches everything when empty', () => {
    expect(matches('', ARP)).toBe(true);
  });

  it('filters by protocol, host, net and port with directions', () => {
    expect(matches('arp', ARP)).toBe(true);
    expect(matches('tcp', ARP)).toBe(false);
    expect(matches('host 10.0.0.1', ARP)).toBe(true);
    expect(matches('src host 10.0.0.66', SSH)).toBe(true);
    expect(matches('dst 10.0.0.66', SSH)).toBe(false);
    expect(matches('net 10.0.0.0/24', WEB)).toBe(true);
    expect(matches('dst port 22', SSH)).toBe(true);
    expect(matches('src port 22', SSH)).toBe(false);
  });

  it('supports and/or/not, parentheses and implicit and', () => {
    expect(matches('tcp port 22', SSH)).toBe(true);
    expect(matches('tcp and not port 22', SSH)).toBe(false);
    expect(matches('port 22 or port 80', WEB)).toBe(true);
    expect(matches('!(port 22 || port 80)', WEB)).toBe(false);
    expect(matches('arp or tcp && port 22', ARP)).toBe(true); // and binds tighter
  });

  it('rejects bad expressions with tcpdump-style errors', () => {
    expect(() => compileFilter('port')).toThrow(/syntax error/);
    expect(() => compileFilter('host banana')).toThrow(/not an IPv4/);
    expect(() => compileFilter('(tcp')).toThrow(/missing "\)"/);
    expect(() => compileFilter('port 70000')).toThrow(/illegal port/);
    expect(() => compileFilter('tcp )')).toThrow(/unexpected/);
    expect(() => compileFilter('gopher')).toThrow(/unknown keyword/);
  });
});
