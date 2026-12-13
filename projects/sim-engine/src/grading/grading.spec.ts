import { describe, expect, it } from 'vitest';
import { parseCidr } from '../addressing/ipv4';
import { runCommand } from '../cli/cli';
import { SimError } from '../errors';
import { lan } from '../testing/lan';
import {
  arpEntry,
  customCheck,
  frameObserved,
  grade,
  hostCanReach,
  hostCannotReach,
  hostHasAddress,
  hostHasGateway,
  macLearnedOn,
} from './checks';

describe('grade', () => {
  it('scores the fraction of passing checks', () => {
    const sim = lan();
    const report = grade(sim, [
      hostHasAddress('pc1', '10.0.0.10/24'),
      hostHasAddress('pc2', '10.0.0.99/24'),
    ]);
    expect(report.score).toBe(0.5);
    expect(report.passed).toBe(false);
    expect(report.results.map((r) => r.passed)).toEqual([true, false]);
  });

  it('describes what it observed without revealing the expected value', () => {
    const sim = lan();
    sim.host('pc2').setAddress(parseCidr('10.0.1.20/24'));
    const [result] = grade(sim, [hostHasAddress('pc2', '10.0.0.20/24')]).results;
    expect(result?.observed).toBe('pc2 has 10.0.1.20/24');
    expect(result?.observed).not.toContain('10.0.0.20');
  });

  it('turns SimErrors into failed checks, but lets programming errors surface', () => {
    const sim = lan();
    const [result] = grade(sim, [hostHasAddress('ghost', '10.0.0.1/24')]).results;
    expect(result).toMatchObject({ passed: false, observed: 'No device with id "ghost"' });

    const broken = customCheck('broken', 'broken', () => {
      throw new TypeError('bug');
    });
    expect(() => grade(sim, [broken])).toThrow(TypeError);
  });

  it('rejects empty or duplicate check lists', () => {
    const sim = lan();
    expect(() => grade(sim, [])).toThrow(SimError);
    const check = hostHasAddress('pc1', '10.0.0.10/24');
    expect(() => grade(sim, [check, check])).toThrow(/unique/);
  });

  it('validates check definitions when the lab is written, not when it is graded', () => {
    expect(() => hostHasAddress('pc1', '10.0.0.10')).toThrow(SimError);
    expect(() => hostCanReach('pc1', 'server')).toThrow(SimError);
  });
});

describe('checks', () => {
  it('checks reachability with an active probe, in both directions', () => {
    const sim = lan();
    const report = grade(sim, [
      hostCanReach('pc1', '10.0.0.20'),
      hostCannotReach('pc1', '10.0.0.99'),
    ]);
    expect(report.passed).toBe(true);
    expect(report.results[0]?.observed).toBe("10.0.0.20 answered pc1's ping");
    expect(report.results[1]?.observed).toBe('pc1 could not find 10.0.0.99 on its network');
  });

  it('checks gateways, ARP entries and MAC learning', () => {
    const sim = lan();
    runCommand(sim, 'pc1', 'ip route add default via 10.0.0.1');
    runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20');

    const report = grade(sim, [
      hostHasGateway('pc1', '10.0.0.1'),
      arpEntry('pc1', '10.0.0.20', 'pc2'),
      arpEntry('pc3', '10.0.0.20'),
      macLearnedOn('sw1', 'pc2', 'Fa0/2'),
      macLearnedOn('sw1', 'pc3', 'Fa0/3'),
    ]);

    expect(report.results.map((r) => [r.id, r.passed])).toEqual([
      ['gateway:pc1', true],
      ['arp:pc1:10.0.0.20', true],
      ['arp:pc3:10.0.0.20', false],
      ['cam:sw1:pc2', true],
      ['cam:sw1:pc3', false],
    ]);
  });

  it('detects frames in the capture', () => {
    const sim = lan();
    const broadcastArp = frameObserved(
      'arp-broadcast',
      'An ARP request was broadcast',
      (c) => c.frame.payload.kind === 'arp' && c.frame.payload.op === 'request',
    );
    expect(grade(sim, [broadcastArp]).passed).toBe(false);
    runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20');
    // One request, captured on each link it crosses: pc1→sw1, then flooded sw1→pc2 and sw1→pc3.
    expect(grade(sim, [broadcastArp]).results[0]?.observed).toBe('3 matching frames captured');
  });
});

describe('a complete lab: "the new PC cannot reach the file server"', () => {
  it('fails while misconfigured and passes once the student fixes it through the CLI', () => {
    const sim = lan();
    sim.host('pc2').setAddress(parseCidr('10.0.1.20/24')); // the lab's planted mistake
    const labChecks = [
      hostHasAddress('pc2', '10.0.0.20/24', { description: 'pc2 is on the office subnet' }),
      hostCanReach('pc1', '10.0.0.20', { description: 'pc1 can reach the file server' }),
    ];

    expect(grade(sim, labChecks).score).toBe(0);

    // The student investigates and repairs pc2.
    expect(runCommand(sim, 'pc2', 'ip addr').output[2]).toContain('10.0.1.20/24');
    expect(runCommand(sim, 'pc2', 'ip addr del 10.0.1.20/24 dev eth0').ok).toBe(true);
    expect(runCommand(sim, 'pc2', 'ip addr add 10.0.0.20/24 dev eth0').ok).toBe(true);

    const report = grade(sim, labChecks);
    expect(report.passed).toBe(true);
    expect(report.score).toBe(1);
  });
});
