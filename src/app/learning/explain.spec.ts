import { bitsOf, subnetFacts, valueOf } from './explain';

describe('explain helpers', () => {
  it('converts between an octet and its bits', () => {
    expect(bitsOf(192)).toEqual([true, true, false, false, false, false, false, false]);
    expect(valueOf(bitsOf(173))).toBe(173);
    expect(valueOf(bitsOf(0))).toBe(0);
  });

  it('describes a subnet', () => {
    const f = subnetFacts('192.168.10.77', 26);
    expect(f).toMatchObject({
      mask: '255.255.255.192',
      network: '192.168.10.64',
      broadcast: '192.168.10.127',
      hosts: 62,
    });
    expect(f.maskBits).toBe('1'.repeat(26) + '0'.repeat(6));
    expect(f.addressBinary).toBe('11000000.10101000.00001010.01001101');
    expect(subnetFacts('10.0.0.1', 32).hosts).toBe(0);
    expect(() => subnetFacts('10.0.0.1', 33)).toThrow(RangeError);
  });
});
