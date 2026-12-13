import { TimelineStep } from './mission.model';

export interface TimelineCheck {
  readonly correct: boolean;
  /** Events already in their right position. */
  readonly inPlace: number;
}

/**
 * The order the student first sees: a shuffle seeded by the step id, so it is stable across
 * visits, and never the solved order.
 */
export function initialOrder(step: TimelineStep): string[] {
  const ids = step.events.map((e) => e.id);
  if (ids.length < 2) return ids;
  let seed = [...step.id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
  const next = (): number => {
    seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
    return seed / 2 ** 32;
  };
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j] as string, order[i] as string];
  }
  if (order.every((id, i) => id === ids[i])) order.reverse();
  return order;
}

export function checkTimeline(step: TimelineStep, order: readonly string[]): TimelineCheck {
  const inPlace = step.events.filter((e, i) => order[i] === e.id).length;
  return { correct: inPlace === step.events.length && order.length === inPlace, inPlace };
}

/** Moves the item at `from` to `to`, returning a new array. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  if (from < 0 || from >= copy.length || to < 0 || to >= copy.length) return copy;
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item as T);
  return copy;
}
