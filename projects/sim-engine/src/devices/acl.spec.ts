import { describe, expect, it } from 'vitest';
import { Ipv4Packet } from '../packets';
import { ip } from '../testing/lan';
import { AccessList, aclKind, addressMatches } from './acl';

function tcp(
  src: string,
  dst: string,
  dstPort: number,
  flags: { syn?: boolean; ack?: boolean; rst?: boolean } = { syn: true },
): Ipv4Packet {
  return {
    kind: 'ipv4',
    src: ip(src),
    dst: ip(dst),
    ttl: 64,
    payload: { protocol: 'tcp', srcPort: 40000, dstPort, seq: 1, ack: 0, flags, data: '' },
  };
}

function ping(src: string, dst: string): Ipv4Packet {
  return {
    kind: 'ipv4',
    src: ip(src),
    dst: ip(dst),
    ttl: 64,
    payload: { protocol: 'icmp', type: 'echo-request', id: 1, seq: 1 },
  };
}

describe('aclKind', () => {
  it('maps 1-99 to standard and 100-199 to extended', () => {
    expect(aclKind(10)).toBe('standard');
    expect(aclKind(110)).toBe('extended');
  });
});

describe('addressMatches', () => {
  it('treats wildcard 1-bits as do-not-care', () => {
    const net = { address: ip('192.168.1.0'), wildcard: ip('0.0.0.255') };
    expect(addressMatches(net, ip('192.168.1.77'))).toBe(true);
    expect(addressMatches(net, ip('192.168.2.77'))).toBe(false);
  });
});

describe('AccessList', () => {
  it('standard list: first match wins and the rest hit the implicit deny', () => {
    const acl = new AccessList(10);
    acl.add(['deny', 'host', '10.0.0.66']);
    acl.add(['permit', '10.0.0.0', '0.0.0.255']);
    expect(acl.evaluate(ping('10.0.0.66', '8.8.8.8'))).toBe('deny');
    expect(acl.evaluate(ping('10.0.0.5', '8.8.8.8'))).toBe('permit');
    expect(acl.evaluate(ping('172.16.0.1', '8.8.8.8'))).toBe('deny');
    expect(acl.entries.map((e) => e.matches)).toEqual([1, 1]);
  });

  it('numbers entries in steps of 10', () => {
    const acl = new AccessList(1);
    acl.add(['permit', 'any']);
    acl.add(['deny', 'any']);
    expect(acl.entries.map((e) => e.sequence)).toEqual([10, 20]);
  });

  it('extended list matches protocol and destination port', () => {
    const acl = new AccessList(110);
    acl.add(['deny', 'tcp', 'any', 'host', '10.0.0.5', 'eq', 'telnet']);
    acl.add(['permit', 'ip', 'any', 'any']);
    expect(acl.evaluate(tcp('1.2.3.4', '10.0.0.5', 23))).toBe('deny');
    expect(acl.evaluate(tcp('1.2.3.4', '10.0.0.5', 80))).toBe('permit');
    expect(acl.evaluate(ping('1.2.3.4', '10.0.0.5'))).toBe('permit');
    expect(acl.entries[0].text).toBe('deny tcp any host 10.0.0.5 eq telnet');
  });

  it('supports port ranges and gt/lt', () => {
    const acl = new AccessList(120);
    acl.add(['permit', 'tcp', 'any', 'any', 'range', '8000', '8080']);
    acl.add(['permit', 'udp', 'any', 'any', 'lt', '100']);
    expect(acl.evaluate(tcp('1.1.1.1', '2.2.2.2', 8042))).toBe('permit');
    expect(acl.evaluate(tcp('1.1.1.1', '2.2.2.2', 8081))).toBe('deny');
  });

  it('established matches only ACK or RST segments', () => {
    const acl = new AccessList(150);
    acl.add(['permit', 'tcp', 'any', 'any', 'established']);
    expect(acl.evaluate(tcp('1.1.1.1', '10.0.0.5', 50000, { syn: true }))).toBe('deny');
    expect(acl.evaluate(tcp('1.1.1.1', '10.0.0.5', 50000, { syn: true, ack: true }))).toBe(
      'permit',
    );
    expect(acl.evaluate(tcp('1.1.1.1', '10.0.0.5', 50000, { rst: true }))).toBe('permit');
  });

  it('rejects bad input with IOS-style errors', () => {
    const ext = new AccessList(100);
    expect(() => ext.add(['allow', 'ip', 'any', 'any'])).toThrow(/permit, deny/);
    expect(() => ext.add(['permit', 'gre', 'any', 'any'])).toThrow(/Protocol/);
    expect(() => ext.add(['permit', 'tcp', 'any'])).toThrow(/Incomplete/);
    expect(() => ext.add(['permit', 'tcp', 'any', 'any', 'range', '90', '80'])).toThrow(/range/);
    expect(() => new AccessList(1).add(['permit', 'any', 'junk'])).toThrow(/Invalid input/);
  });

  it('permitsSource selects NAT traffic without counting', () => {
    const acl = new AccessList(1);
    acl.add(['permit', '192.168.1.0', '0.0.0.255']);
    expect(acl.permitsSource(ip('192.168.1.9'))).toBe(true);
    expect(acl.permitsSource(ip('10.0.0.1'))).toBe(false);
    expect(acl.entries[0].matches).toBe(0);
  });
});
