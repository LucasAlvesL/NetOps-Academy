import { StepKind } from './mission.model';

/** XP a step is worth when solved cleanly. */
export const BASE_XP: Readonly<Record<StepKind, number>> = {
  briefing: 0,
  explain: 10,
  guided: 20,
  predict: 5,
  'worked-example': 10,
  question: 20,
  timeline: 25,
  lab: 50,
  debrief: 15,
};

/** Cost of the 1st, 2nd and 3rd hint. Hints reduce the step's reward, never total XP. */
export const HINT_COSTS = [5, 10, 20] as const;
export const WRONG_ATTEMPT_COST = 3;

/**
 * The full solution can be revealed only after real effort: every hint used and at least this
 * many wrong attempts. Revealing earns no XP for the step and schedules the concept for early review.
 */
export const REVEAL_AFTER_WRONG_ATTEMPTS = 2;

/** Replaying a completed mission earns this share of its XP (practice is rewarded, farming is not). */
export const REPLAY_XP_FACTOR = 0.25;
export const REVIEW_XP = 5;
export const MASTERY_XP = 100;

export function totalHintCost(hintsShown: number): number {
  return HINT_COSTS.slice(0, hintsShown).reduce((sum, cost) => sum + cost, 0);
}

export function nextHintCost(hintsShown: number): number | null {
  return HINT_COSTS[hintsShown] ?? null;
}

export interface EffortRecord {
  readonly hintsShown: number;
  readonly wrongAttempts: number;
  readonly revealed: boolean;
}

export function canReveal(effort: EffortRecord): boolean {
  return (
    effort.hintsShown >= HINT_COSTS.length && effort.wrongAttempts >= REVEAL_AFTER_WRONG_ATTEMPTS
  );
}

export function earnedXp(base: number, effort: EffortRecord): number {
  if (effort.revealed) return 0;
  const penalty = totalHintCost(effort.hintsShown) + effort.wrongAttempts * WRONG_ATTEMPT_COST;
  return Math.max(0, base - penalty);
}
