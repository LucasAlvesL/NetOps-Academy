import { ReviewCard } from '../core/progress/progress.model';

/**
 * Spaced repetition (SM-2). Each concept has one card. Recall quality 0-5 updates the card's
 * ease and interval: good recall pushes the next review further out, a lapse brings it back soon.
 */
export type RecallQuality = 0 | 1 | 2 | 3 | 4 | 5;

export const DAY_MS = 86_400_000;
export const INITIAL_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 5;
/** After a lapse the concept comes back within the same study session. */
export const RELEARN_INTERVAL_DAYS = 10 / (24 * 60);

export function scheduleReview(
  previous: ReviewCard | undefined,
  conceptId: string,
  quality: RecallQuality,
  now: Date,
): ReviewCard {
  const ease = clamp(
    (previous?.ease ?? INITIAL_EASE) + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02),
    MIN_EASE,
    MAX_EASE,
  );
  let reps: number;
  let intervalDays: number;
  if (quality < 3) {
    reps = 0;
    intervalDays = RELEARN_INTERVAL_DAYS;
  } else {
    reps = (previous?.reps ?? 0) + 1;
    intervalDays =
      reps === 1 ? 1 : reps === 2 ? 6 : Math.round(Math.max(previous?.intervalDays ?? 1, 1) * ease);
  }
  return {
    id: conceptId,
    conceptId,
    ease: Math.round(ease * 100) / 100,
    reps,
    intervalDays,
    dueAt: new Date(now.getTime() + intervalDays * DAY_MS).toISOString(),
  };
}

export function isDue(card: ReviewCard, now: Date): boolean {
  return Date.parse(card.dueAt) <= now.getTime();
}

/** When the next card becomes due, or null when there are no cards. */
export function nextDueAt(cards: readonly ReviewCard[]): string | null {
  return cards.reduce<string | null>(
    (earliest, card) => (earliest === null || card.dueAt < earliest ? card.dueAt : earliest),
    null,
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
