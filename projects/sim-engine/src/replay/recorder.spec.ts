import { describe, expect, it } from 'vitest';
import { LAN_SPEC } from '../testing/lan';
import { MAX_REPLAY_BEATS, recordScenario } from './recorder';

describe('recordScenario', () => {
  const beats = [{ device: 'pc1', command: 'ping -c 1 10.0.0.20' }];
  const watch = [
    { device: 'pc1', table: 'arp' as const },
    { device: 'sw1', table: 'mac' as const },
  ];

  it('records ARP then ICMP hops in order, with the CLI output', () => {
    const rec = recordScenario(LAN_SPEC, beats, watch);
    const [beat] = rec.beats;
    expect(beat?.ok).toBe(true);
    expect(beat?.output.join('\n')).toContain('1 received');
    const kinds = beat?.frames.map((f) => `${f.protocol}:${f.from}>${f.to}`) ?? [];
    // pc1 broadcasts the ARP request; the switch floods it to pc2 and pc3.
    expect(kinds.slice(0, 3)).toEqual(['arp:pc1>sw1', 'arp:sw1>pc2', 'arp:sw1>pc3']);
    expect(beat?.frames[0]?.broadcast).toBe(true);
    expect(beat?.frames[0]?.summary).toContain('who-has 10.0.0.20 tell 10.0.0.10');
    // Then the reply comes back, and the echo request/reply follow.
    expect(kinds).toContain('arp:pc2>sw1');
    expect(kinds.filter((k) => k.startsWith('icmp')).length).toBe(4);
    expect(rec.truncated).toBe(false);
    expect(rec.network.devices.map((d) => d.id)).toEqual(['sw1', 'pc1', 'pc2', 'pc3']);
  });

  it('snapshots watched tables as frames land: the switch learns, the ARP cache fills', () => {
    const rec = recordScenario(LAN_SPEC, beats, watch);
    expect(rec.initialTables.every((t) => t.rows.length === 0)).toBe(true);
    const frames = rec.beats[0]?.frames ?? [];
    const first = frames[0];
    const macAfterFirst = first?.tables.find((t) => t.table === 'mac');
    expect(macAfterFirst?.rows).toEqual([[expect.any(String), 'Fa0/1']]);
    const arpEnd = rec.beats[0]?.tables.find((t) => t.table === 'arp');
    expect(arpEnd?.rows.map((r) => r[0])).toEqual(['10.0.0.20']);
    const arpIndex = frames.findIndex((f) =>
      f.tables.some((t) => t.table === 'arp' && t.rows.length > 0),
    );
    // The cache fills when the ARP reply arrives, before any ICMP is sent.
    expect(frames[arpIndex]?.protocol).toBe('arp');
  });

  it('is deterministic and keeps failed commands as beats', () => {
    const a = recordScenario(LAN_SPEC, beats, watch);
    const b = recordScenario(LAN_SPEC, beats, watch);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const bad = recordScenario(LAN_SPEC, [{ device: 'pc1', command: 'nonsense' }]);
    expect(bad.beats[0]?.ok).toBe(false);
    expect(bad.beats[0]?.frames).toEqual([]);
  });

  it('caps the number of beats', () => {
    const many = Array.from({ length: MAX_REPLAY_BEATS + 1 }, () => beats[0]!);
    expect(() => recordScenario(LAN_SPEC, many)).toThrow(RangeError);
  });
});
