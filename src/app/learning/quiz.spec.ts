import { CONCEPTS, CONCEPTS_BY_ID, conceptsForWorld, missionsForWorld } from '../content/catalog';
import { ReviewCard } from '../core/progress/progress.model';
import { WORLDS } from '../content/worlds';
import { QuestionStep } from './mission.model';
import { buildMasteryQuiz, buildReviewSession, shuffle } from './quiz';

const now = new Date('2026-03-10T12:00:00.000Z');
const card = (conceptId: string, dueAt: string, reps = 0): ReviewCard => ({
  id: conceptId,
  conceptId,
  dueAt,
  reps,
  ease: 2.5,
  intervalDays: 1,
});

describe('shuffle', () => {
  it('is deterministic per seed and keeps every item', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffle(items, 1)).toEqual(shuffle(items, 1));
    expect(shuffle(items, 1)).not.toEqual(shuffle(items, 2));
    expect([...shuffle(items, 3)].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('buildMasteryQuiz', () => {
  // Phrases that tie a question to its mission's lab, replay or previous question.
  const CONTEXTUAL =
    /\b(in the try it|in the animation|before (the|your) fix|previous question|in that split|and its)\b/i;

  it('marks every question that leans on its mission, and never asks those in a mastery check', () => {
    const missions = WORLDS.flatMap((w) => missionsForWorld(w.id));
    const questions = missions.flatMap((m) =>
      m.steps.filter((s): s is QuestionStep => s.kind === 'question'),
    );
    const unmarked = questions.filter((q) => CONTEXTUAL.test(q.prompt) && !q.missionOnly);
    expect(unmarked.map((q) => q.id)).toEqual([]);

    const sizes: number[] = [];
    for (const w of WORLDS) {
      const quiz = buildMasteryQuiz(conceptsForWorld(w.id), missionsForWorld(w.id), 7, 1000);
      expect(quiz.filter((q) => q.missionOnly).map((q) => q.id)).toEqual([]);
      sizes.push(quiz.length);
    }
    // Enough standalone questions left for a real check in every world (World 6 is the smallest).
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(8);
  });

  it('mixes review and mission questions without duplicates', () => {
    const quiz = buildMasteryQuiz(CONCEPTS, missionsForWorld('w0'), 42);
    expect(quiz.length).toBe(10);
    expect(new Set(quiz.map((q) => q.id)).size).toBe(quiz.length);
    expect(quiz.every((q) => q.kind === 'question')).toBe(true);
  });

  it('caps at the requested size', () => {
    expect(buildMasteryQuiz(CONCEPTS, [], 1, 3)).toHaveLength(3);
  });
});

describe('buildReviewSession', () => {
  it('returns due cards, most overdue first, skipping future ones', () => {
    const items = buildReviewSession(
      [
        card('w0-hex', '2026-03-09T00:00:00.000Z'),
        card('w0-binary', '2026-03-01T00:00:00.000Z'),
        card('w0-host-config', '2026-04-01T00:00:00.000Z'),
      ],
      CONCEPTS_BY_ID,
      now,
    );
    expect(items.map((i) => i.card.conceptId)).toEqual(['w0-binary', 'w0-hex']);
  });

  it('rotates the question with the number of repetitions', () => {
    const first = buildReviewSession(
      [card('w0-binary', '2026-03-01T00:00:00.000Z', 0)],
      CONCEPTS_BY_ID,
      now,
    );
    const second = buildReviewSession(
      [card('w0-binary', '2026-03-01T00:00:00.000Z', 1)],
      CONCEPTS_BY_ID,
      now,
    );
    expect(first[0]?.question.id).not.toBe(second[0]?.question.id);
  });

  it('skips cards whose concept no longer exists', () => {
    expect(
      buildReviewSession([card('gone', '2026-03-01T00:00:00.000Z')], CONCEPTS_BY_ID, now),
    ).toEqual([]);
  });
});
