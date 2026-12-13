import { describe, expect, it } from 'vitest';
import { SimError } from '../errors';
import {
  broadcastAddress,
  formatCidr,
  formatIpv4,
  inSubnet,
  isIpv4,
  maskToPrefix,
  networkAddress,
  parseCidr,
  parseIpv4,
  prefixToMask,
} from './ipv4';

describe('parseIpv4 / formatIpv4', () => {
  it('round-trips addresses, including the extremes', () => {
    for (const text of ['0.0.0.0', '10.0.0.1', '192.168.1.254', '255.255.255.255']) {
      expect(formatIpv4(parseIpv4(text))).toBe(text);
    }
    expect(parseIpv4('255.255.255.255')).toBe(0xffffffff);
    expect(parseIpv4(' 10.0.0.1 ')).toBe(0x0a000001);
  });

  it.each([
    '',
    '10.0.0',
    '10.0.0.0.1',
    '256.0.0.1',
    '10.0.0.-1',
    '10.0.0.a',
    '010.0.0.1',
    '1..2.3',
  ])('rejects %j', (text) => {
    expect(() => parseIpv4(text)).toThrow(SimError);
    expect(isIpv4(text)).toBe(false);
  });
});

describe('masks and prefixes', () => {
  it('converts prefixes to masks', () => {
    expect(formatIpv4(prefixToMask(24))).toBe('255.255.255.0');
    expect(formatIpv4(prefixToMask(26))).toBe('255.255.255.192');
    expect(prefixToMask(0)).toBe(0);
    expect(prefixToMask(32)).toBe(0xffffffff);
  });

  it('converts masks back to prefixes', () => {
    expect(maskToPrefix(parseIpv4('255.255.255.0'))).toBe(24);
    expect(maskToPrefix(parseIpv4('255.255.240.0'))).toBe(20);
    expect(maskToPrefix(0)).toBe(0);
    expect(maskToPrefix(0xffffffff)).toBe(32);
  });

  it('rejects non-contiguous masks and bad prefixes', () => {
    expect(() => maskToPrefix(parseIpv4('255.0.255.0'))).toThrow(/contiguous/);
    expect(() => prefixToMask(33)).toThrow(SimError);
    expect(() => prefixToMask(-1)).toThrow(SimError);
    expect(() => prefixToMask(1.5)).toThrow(SimError);
  });
});

describe('CIDR and subnet maths', () => {
  it('parses and formats CIDR notation', () => {
    const cidr = parseCidr('192.168.1.130/26');
    expect(cidr).toEqual({ address: parseIpv4('192.168.1.130'), prefix: 26 });
    expect(formatCidr(cidr)).toBe('192.168.1.130/26');
  });

  it.each(['10.0.0.1', '10.0.0.1/', '10.0.0.1/33', '10.0.0.1/24/1', '10.0.0.1/x'])(
    'rejects CIDR %j',
    (text) => expect(() => parseCidr(text)).toThrow(SimError),
  );

  it('computes network and broadcast addresses', () => {
    const ip = parseIpv4('192.168.1.130');
    expect(formatIpv4(networkAddress(ip, 26))).toBe('192.168.1.128');
    expect(formatIpv4(broadcastAddress(ip, 26))).toBe('192.168.1.191');
    expect(formatIpv4(broadcastAddress(parseIpv4('200.1.2.3'), 8))).toBe('200.255.255.255');
  });

  it('decides subnet membership the way a host does', () => {
    const lan = parseCidr('10.0.0.10/24');
    expect(inSubnet(parseIpv4('10.0.0.200'), lan)).toBe(true);
    expect(inSubnet(parseIpv4('10.0.1.20'), lan)).toBe(false);
    // The classic mistake: a /16 host thinks 10.0.1.20 is local.
    expect(inSubnet(parseIpv4('10.0.1.20'), parseCidr('10.0.0.10/16'))).toBe(true);
  });
});
