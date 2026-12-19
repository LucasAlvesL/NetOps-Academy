import { createRng } from '@netops/sim-engine/rng';
import { ReviewCard } from '../core/progress/progress.model';
import { Concept, Mission, QuestionStep } from './mission.model';
import { isDue } from './srs';

/** Number of questions in a world's mastery check (fewer if the world has fewer). */
export const MASTERY_QUIZ_SIZE = 10;
export const MAX_REVIEW_SESSION = 20;

/**
 * Mastery check: interleaved retrieval across the whole world, no hints. Questions come from the
 * concepts' review pools plus the missions' practice questions, shuffled so topics are mixed.
 * Questions tied to one mission's lab or story are left out: a world later, nobody should need
 * to remember which host was the scanner.
 */
export function buildMasteryQuiz(
  concepts: readonly Concept[],
  missions: readonly Mission[],
  seed: number,
  size = MASTERY_QUIZ_SIZE,
): QuestionStep[] {
  const pool = [
    ...concepts.flatMap((c) => c.reviewQuestions),
    ...missions.flatMap((m) =>
      m.steps.filter((s): s is QuestionStep => s.kind === 'question' && !s.missionOnly),
    ),
  ];
  return shuffle(pool, seed).slice(0, size);
}

export interface ReviewItem {
  readonly card: ReviewCard;
  readonly question: QuestionStep;
}

/**
 * Due review cards, most overdue first, each with a question for its concept. The question
 * rotates with the card's repetitions, so the student retrieves the idea, not one memorised answer.
 */
export function buildReviewSession(
  cards: readonly ReviewCard[],
  concepts: ReadonlyMap<string, Concept>,
  now: Date,
  limit = MAX_REVIEW_SESSION,
): ReviewItem[] {
  return cards
    .filter((card) => isDue(card, now))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .flatMap((card): ReviewItem[] => {
      const questions = concepts.get(card.conceptId)?.reviewQuestions ?? [];
      const question = questions[card.reps % Math.max(questions.length, 1)];
      return question ? [{ card, question }] : [];
    })
    .slice(0, limit);
}

/** Seeded Fisher-Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const rng = createRng(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}
