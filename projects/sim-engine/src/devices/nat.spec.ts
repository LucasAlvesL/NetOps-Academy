import { describe, expect, it } from 'vitest';
import { Ipv4Packet } from '../packets';
import { ip } from '../testing/lan';
import { NatTable, formatEndpoint } from './nat';

const PUBLIC = ip('203.0.113.1');
const allowAll = (): boolean => true;

function tcp(src: string, srcPort: number, dst: string, dstPort: number): Ipv4Packet {
  return {
    kind: 'ipv4',
    src: ip(src),
    dst: ip(dst),
    ttl: 64,
    payload: { protocol: 'tcp', srcPort, dstPort, seq: 1, ack: 0, flags: { syn: true }, data: '' },
  };
}

function ports(p: Ipv4Packet): [number, number] {
  const t = p.payload;
  if (t.protocol === 'icmp') throw new Error('expected tcp/udp');
  return [t.srcPort, t.dstPort];
}

function patTable(): NatTable {
  const nat = new NatTable();
  nat.setDynamic({ acl: 1, outsideInterface: 'Gi0/1' });
  return nat;
}

describe('NatTable PAT', () => {
  it('rewrites the source to the outside address and reverses replies', () => {
    const nat = patTable();
    const out = nat.translateOutbound(tcp('192.168.1.10', 40000, '8.8.8.8', 80), PUBLIC, allowAll);
    expect(out?.src).toBe(PUBLIC);
    expect(ports(out!)).toEqual([40000, 80]);

    const back = nat.translateInbound(tcp('8.8.8.8', 80, '203.0.113.1', 40000));
    expect(back?.dst).toBe(ip('192.168.1.10'));
    expect(ports(back!)).toEqual([80, 40000]);
  });

  it('gives a clashing inside port a new global port', () => {
    const nat = patTable();
    nat.translateOutbound(tcp('192.168.1.10', 40000, '8.8.8.8', 80), PUBLIC, allowAll);
    const second = nat.translateOutbound(
      tcp('192.168.1.11', 40000, '8.8.8.8', 80),
      PUBLIC,
      allowAll,
    );
    expect(ports(second!)[0]).toBe(1024);
    expect(nat.translations()).toHaveLength(2);
  });

  it('reuses the same translation for the same flow', () => {
    const nat = patTable();
    nat.translateOutbound(tcp('192.168.1.10', 40000, '8.8.8.8', 80), PUBLIC, allowAll);
    nat.translateOutbound(tcp('192.168.1.10', 40000, '8.8.8.8', 80), PUBLIC, allowAll);
    expect(nat.translations()).toHaveLength(1);
  });

  it('leaves traffic the ACL does not select untranslated', () => {
    const nat = patTable();
    expect(
      nat.translateOutbound(tcp('10.9.9.9', 1, '8.8.8.8', 80), PUBLIC, () => false),
    ).toBeNull();
  });

  it('drops unsolicited inbound traffic', () => {
    expect(patTable().translateInbound(tcp('6.6.6.6', 5555, '203.0.113.1', 3389))).toBeNull();
  });

  it('clearDynamic removes dynamic translations only', () => {
    const nat = patTable();
    nat.addStatic({
      protocol: null,
      local: { ip: ip('192.168.1.5'), port: null },
      global: { ip: ip('203.0.113.5'), port: null },
    });
    nat.translateOutbound(tcp('192.168.1.10', 40000, '8.8.8.8', 80), PUBLIC, allowAll);
    nat.clearDynamic();
    expect(nat.translations().map((t) => t.isStatic)).toEqual([true]);
  });
});

describe('NatTable static', () => {
  it('one-to-one NAT maps both directions', () => {
    const nat = new NatTable();
    nat.addStatic({
      protocol: null,
      local: { ip: ip('192.168.1.5'), port: null },
      global: { ip: ip('203.0.113.5'), port: null },
    });
    expect(
      nat.translateOutbound(tcp('192.168.1.5', 1234, '8.8.8.8', 53), null, allowAll)?.src,
    ).toBe(ip('203.0.113.5'));
    expect(nat.translateInbound(tcp('6.6.6.6', 999, '203.0.113.5', 22))?.dst).toBe(
      ip('192.168.1.5'),
    );
  });

  it('port forwarding exposes one port only', () => {
    const nat = new NatTable();
    nat.addStatic({
      protocol: 'tcp',
      local: { ip: ip('192.168.1.20'), port: 3389 },
      global: { ip: PUBLIC, port: 3389 },
    });
    const fwd = nat.translateInbound(tcp('6.6.6.6', 5555, '203.0.113.1', 3389));
    expect(fwd?.dst).toBe(ip('192.168.1.20'));
    expect(nat.translateInbound(tcp('6.6.6.6', 5555, '203.0.113.1', 22))).toBeNull();
  });

  it('rejects a clashing static entry and removes an existing one', () => {
    const nat = new NatTable();
    const rule = {
      protocol: null,
      local: { ip: ip('192.168.1.5'), port: null },
      global: { ip: ip('203.0.113.5'), port: null },
    } as const;
    nat.addStatic(rule);
    expect(() => nat.addStatic(rule)).toThrow(/Similar static entry/);
    expect(nat.removeStatic(rule)).toBe(true);
    expect(nat.removeStatic(rule)).toBe(false);
  });
});

describe('formatEndpoint', () => {
  it('prints ip:port, or --- for none', () => {
    expect(formatEndpoint({ ip: PUBLIC, port: 80 })).toBe('203.0.113.1:80');
    expect(formatEndpoint(null)).toBe('---');
  });
});
