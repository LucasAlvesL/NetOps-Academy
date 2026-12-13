import { describe, expect, it } from 'vitest';
import { SimError } from './errors';
import { Scheduler } from './scheduler';

describe('Scheduler', () => {
  it('runs events in time order, and same-time events in scheduling order', () => {
    const s = new Scheduler();
    const log: string[] = [];
    s.schedule(5, () => log.push('c@5'));
    s.schedule(1, () => log.push('a@1'));
    s.schedule(5, () => log.push('d@5'));
    s.schedule(1, () => log.push('b@1'));
    s.runUntilIdle();
    expect(log).toEqual(['a@1', 'b@1', 'c@5', 'd@5']);
    expect(s.now).toBe(5);
  });

  it('keeps order across many interleaved events (heap correctness)', () => {
    const s = new Scheduler();
    const times: number[] = [];
    const delays = [9, 3, 7, 1, 8, 2, 6, 4, 5, 0, 3, 7];
    delays.forEach((d) => s.schedule(d, () => times.push(s.now)));
    s.runUntilIdle();
    expect(times).toEqual([...delays].sort((x, y) => x - y));
  });

  it('runs events scheduled during a run, relative to the current time', () => {
    const s = new Scheduler();
    const log: number[] = [];
    s.schedule(10, () => s.schedule(5, () => log.push(s.now)));
    s.runUntilIdle();
    expect(log).toEqual([15]);
  });

  it('runFor stops at the window end and advances the clock', () => {
    const s = new Scheduler();
    const log: number[] = [];
    s.schedule(50, () => log.push(50));
    s.schedule(150, () => log.push(150));
    const result = s.runFor(100);
    expect(log).toEqual([50]);
    expect(s.now).toBe(100);
    expect(result.stoppedBy).toBe('time');
    expect(s.pending).toBe(1);
  });

  it('stops at the event limit instead of hanging', () => {
    const s = new Scheduler();
    const tick = (): void => s.schedule(1, tick);
    tick();
    const result = s.runUntilIdle(1_000);
    expect(result).toEqual({ eventsProcessed: 1_000, stoppedBy: 'event-limit' });
  });

  it('runUntil stops when the condition holds, or at the timeout', () => {
    const s = new Scheduler();
    let done = false;
    s.schedule(30, () => (done = true));
    expect(s.runUntil(() => done, 100).stoppedBy).toBe('condition');
    expect(s.now).toBe(30);

    s.schedule(500, () => undefined);
    expect(s.runUntil(() => false, 100).stoppedBy).toBe('time');
    expect(s.now).toBe(130);
  });

  it('rejects negative or non-finite delays', () => {
    const s = new Scheduler();
    expect(() => s.schedule(-1, () => undefined)).toThrow(SimError);
    expect(() => s.schedule(Number.NaN, () => undefined)).toThrow(SimError);
    expect(() => s.runFor(Number.POSITIVE_INFINITY)).toThrow(SimError);
  });
});
