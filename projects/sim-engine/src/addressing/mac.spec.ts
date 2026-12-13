import { describe, expect, it } from 'vitest';
import { SimError } from '../errors';
import { createRng } from '../rng';
import {
  BROADCAST_MAC,
  formatMacCisco,
  isMulticastMac,
  macFromOctets,
  parseMac,
  randomMac,
} from './mac';

describe('parseMac', () => {
  it('normalises every common notation to lower-case colon form', () => {
    expect(parseMac('02:1A:2B:3C:4D:5E')).toBe('02:1a:2b:3c:4d:5e');
    expect(parseMac('02-1a-2b-3c-4d-5e')).toBe('02:1a:2b:3c:4d:5e');
    expect(parseMac('021a.2b3c.4d5e')).toBe('02:1a:2b:3c:4d:5e');
  });

  it.each(['', '02:1a:2b:3c:4d', '02:1a:2b:3c:4d:5e:6f', '02:1a-2b:3c:4d:5e', 'zz:1a:2b:3c:4d:5e'])(
    'rejects %j',
    (text) => expect(() => parseMac(text)).toThrow(SimError),
  );
});

describe('MAC helpers', () => {
  it('detects broadcast and multicast by the group bit', () => {
    expect(isMulticastMac(BROADCAST_MAC)).toBe(true);
    expect(isMulticastMac(parseMac('01:00:5e:00:00:01'))).toBe(true);
    expect(isMulticastMac(parseMac('02:00:00:00:00:01'))).toBe(false);
  });

  it('formats Cisco dotted notation', () => {
    expect(formatMacCisco(parseMac('02:1a:2b:3c:4d:5e'))).toBe('021a.2b3c.4d5e');
  });

  it('builds MACs from octets and rejects bad octets', () => {
    expect(macFromOctets([2, 0, 0, 0, 0, 255])).toBe('02:00:00:00:00:ff');
    expect(() => macFromOctets([1, 2, 3])).toThrow(SimError);
    expect(() => macFromOctets([256, 0, 0, 0, 0, 0])).toThrow(SimError);
  });

  it('generates reproducible, locally administered unicast MACs', () => {
    const a = randomMac(createRng(5));
    expect(a).toBe(randomMac(createRng(5)));
    const first = parseInt(a.slice(0, 2), 16);
    expect(first & 0x01).toBe(0); // unicast
    expect(first & 0x02).toBe(2); // locally administered
  });
});
