import { Mission, Step, StepKind } from './mission.model';
import { BASE_XP, EffortRecord, REPLAY_XP_FACTOR, earnedXp } from './scoring';
import { RecallQuality } from './srs';

/** The outcome of one finished step. */
export interface StepOutcome extends EffortRecord {
  readonly stepId: string;
  readonly kind: StepKind;
  readonly conceptId: string | null;
  /** Predict steps only: whether the prediction was right. Wrong predictions are not penalised. */
  readonly predictedCorrectly?: boolean;
  /** Debrief steps only: share of rubric ideas covered, 0..1. */
  readonly rubricScore?: number;
}

export interface MissionResult {
  /** Share of the mission's available XP earned, 0..1. Stored as the lesson's best score. */
  readonly score: number;
  readonly xpEarned: number;
  readonly hintsUsed: number;
  /** One recall-quality rating per concept practised, for spaced review. */
  readonly concepts: ReadonlyMap<string, RecallQuality>;
}

export const EMPTY_EFFORT: EffortRecord = { hintsShown: 0, wrongAttempts: 0, revealed: false };

export function conceptOf(step: Step): string | null {
  return 'conceptId' in step ? step.conceptId : null;
}

/** XP for one step. Predictions pay for committing, right or wrong: guessing first is the point. */
export function stepXp(outcome: StepOutcome): number {
  const base = BASE_XP[outcome.kind];
  if (outcome.kind === 'debrief')
    return Math.round(base * (0.4 + 0.6 * (outcome.rubricScore ?? 0)));
  return earnedXp(base, outcome);
}

/**
 * How well a concept was recalled, on the SM-2 0-5 scale. A revealed answer is a lapse, so the
 * concept comes back for review within minutes.
 */
export function recallQuality(effort: EffortRecord): RecallQuality {
  if (effort.revealed) return 1;
  if (effort.hintsShown === 0 && effort.wrongAttempts === 0) return 5;
  if (effort.hintsShown === 0 && effort.wrongAttempts === 1) return 4;
  if (effort.hintsShown <= 1 && effort.wrongAttempts <= 2) return 3;
  return 2;
}

/** Summarises a completed run. A replay earns only part of the XP, so grinding is not rewarded. */
export function summarizeMission(
  mission: Mission,
  outcomes: readonly StepOutcome[],
  isReplay: boolean,
): MissionResult {
  const available = mission.steps.reduce((sum, step) => sum + BASE_XP[step.kind], 0);
  const earned = outcomes.reduce((sum, outcome) => sum + stepXp(outcome), 0);
  const concepts = new Map<string, RecallQuality>();
  for (const outcome of outcomes) {
    // Predictions are made before teaching, so they say nothing about recall.
    if (outcome.conceptId === null || outcome.kind === 'predict') continue;
    const quality = recallQuality(outcome);
    // The weakest showing for a concept decides when it comes back.
    concepts.set(
      outcome.conceptId,
      Math.min(concepts.get(outcome.conceptId) ?? 5, quality) as RecallQuality,
    );
  }
  return {
    score: available === 0 ? 1 : Math.min(1, earned / available),
    xpEarned: isReplay ? Math.round(earned * REPLAY_XP_FACTOR) : earned,
    hintsUsed: outcomes.reduce((sum, outcome) => sum + outcome.hintsShown, 0),
    concepts,
  };
}
