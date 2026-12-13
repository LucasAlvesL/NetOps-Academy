import { SimError } from './errors';

/** Simulated time in milliseconds since the simulation started. */
export type TimeMs = number;

/** Safety net: a switching loop floods forever, so every run is capped. */
export const DEFAULT_MAX_EVENTS = 100_000;

export type StopReason = 'idle' | 'time' | 'condition' | 'event-limit';

export interface RunResult {
  readonly eventsProcessed: number;
  readonly stoppedBy: StopReason;
}

interface ScheduledEvent {
  readonly time: TimeMs;
  readonly seq: number;
  readonly action: () => void;
}

/**
 * Deterministic discrete-event scheduler.
 * Events run in time order; events due at the same time run in the order they were scheduled.
 * Nothing depends on wall-clock time, so a scenario always replays identically.
 */
export class Scheduler {
  private readonly heap: ScheduledEvent[] = [];
  private nextSeq = 0;
  private clock: TimeMs = 0;

  get now(): TimeMs {
    return this.clock;
  }

  get pending(): number {
    return this.heap.length;
  }

  schedule(delayMs: number, action: () => void): void {
    if (!Number.isFinite(delayMs) || delayMs < 0) {
      throw new SimError('invalid-argument', `Delay must be a non-negative number, got ${delayMs}`);
    }
    this.push({ time: this.clock + delayMs, seq: this.nextSeq++, action });
  }

  /** Runs everything due within `durationMs`, then advances the clock to the end of the window. */
  runFor(durationMs: number, maxEvents = DEFAULT_MAX_EVENTS): RunResult {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
      throw new SimError(
        'invalid-argument',
        `Duration must be a non-negative number, got ${durationMs}`,
      );
    }
    const end = this.clock + durationMs;
    const result = this.run(end, null, maxEvents);
    if (result.stoppedBy !== 'event-limit') this.clock = end;
    return result;
  }

  /** Runs until no events remain (or the event limit is hit). */
  runUntilIdle(maxEvents = DEFAULT_MAX_EVENTS): RunResult {
    return this.run(Number.POSITIVE_INFINITY, null, maxEvents);
  }

  /** Runs until `condition()` is true, at most `timeoutMs` of simulated time. */
  runUntil(condition: () => boolean, timeoutMs: number, maxEvents = DEFAULT_MAX_EVENTS): RunResult {
    if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
      throw new SimError(
        'invalid-argument',
        `Timeout must be a non-negative number, got ${timeoutMs}`,
      );
    }
    const end = this.clock + timeoutMs;
    const result = this.run(end, condition, maxEvents);
    if (result.stoppedBy === 'time') this.clock = end;
    return result;
  }

  private run(until: TimeMs, condition: (() => boolean) | null, maxEvents: number): RunResult {
    let processed = 0;
    for (;;) {
      if (condition?.()) return { eventsProcessed: processed, stoppedBy: 'condition' };
      const next = this.heap[0];
      if (!next) return { eventsProcessed: processed, stoppedBy: 'idle' };
      if (next.time > until) return { eventsProcessed: processed, stoppedBy: 'time' };
      if (processed >= maxEvents) return { eventsProcessed: processed, stoppedBy: 'event-limit' };
      this.pop();
      this.clock = next.time;
      next.action();
      processed++;
    }
  }

  // Binary min-heap ordered by (time, seq).
  private push(event: ScheduledEvent): void {
    const heap = this.heap;
    heap.push(event);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!before(heap[i] as ScheduledEvent, heap[parent] as ScheduledEvent)) break;
      [heap[i], heap[parent]] = [heap[parent] as ScheduledEvent, heap[i] as ScheduledEvent];
      i = parent;
    }
  }

  private pop(): void {
    const heap = this.heap;
    const last = heap.pop();
    if (heap.length === 0 || !last) return;
    heap[0] = last;
    let i = 0;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (
        left < heap.length &&
        before(heap[left] as ScheduledEvent, heap[smallest] as ScheduledEvent)
      )
        smallest = left;
      if (
        right < heap.length &&
        before(heap[right] as ScheduledEvent, heap[smallest] as ScheduledEvent)
      )
        smallest = right;
      if (smallest === i) return;
      [heap[i], heap[smallest]] = [heap[smallest] as ScheduledEvent, heap[i] as ScheduledEvent];
      i = smallest;
    }
  }
}

function before(a: ScheduledEvent, b: ScheduledEvent): boolean {
  return a.time < b.time || (a.time === b.time && a.seq < b.seq);
}
