import { StepOutcome } from '../../../learning/mission-flow';

/** What a step component reports when the student finishes it; the player adds the step identity. */
export type StepResult = Omit<StepOutcome, 'stepId' | 'kind' | 'conceptId'> & {
  /** Solved on the first attempt with no hints. Used by mastery checks. */
  readonly firstTry?: boolean;
};

export const NO_EFFORT: StepResult = { hintsShown: 0, wrongAttempts: 0, revealed: false };
