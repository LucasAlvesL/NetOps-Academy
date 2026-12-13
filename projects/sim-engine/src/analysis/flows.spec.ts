import { describe, expect, it } from 'vitest';
import { CapturedFrame } from '../network';
import { lan, ip } from '../testing/lan';
import { summarizeFlows } from './flows';

describe('summarizeFlows', () => {
  it('ranks talkers and groups conversations, counting flooded frames once', () => {
    const sim = lan();
    const session = sim.host('pc1').ping(ip('10.0.0.20'), { count: 3 });
    sim.runUntil(() => session.done, 10_000);
    const captured: readonly CapturedFrame[] = sim.network.capture();
    const summary = summarizeFlows(captured);
    // ARP request + reply, then 3 echo requests and 3 replies.
    expect(summary.frames).toBe(8);
    expect(summary.talkers.slice(0, 2).map((t) => [t.ip, t.sent])).toEqual([
      [ip('10.0.0.10'), 4],
      [ip('10.0.0.20'), 4],
    ]);
    const icmp = summary.conversations.find((c) => c.protocol === 'icmp');
    expect(icmp).toMatchObject({ a: ip('10.0.0.10'), b: ip('10.0.0.20'), frames: 6 });
  });
});
