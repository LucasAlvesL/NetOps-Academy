import { TestBed } from '@angular/core/testing';
import { W0_MISSIONS } from '../content/w0/w0-missions';
import { ProgressStore } from '../core/progress/progress.store';
import { TestDbContext, provideTestDb } from '../testing/test-db';
import { LearningStore } from './learning.store';
import { EMPTY_EFFORT, StepOutcome, conceptOf } from './mission-flow';
import { Mission } from './mission.model';
import { DAY_MS } from './srs';

function cleanRun(mission: Mission): StepOutcome[] {
  return mission.steps.map((step) => ({
    ...EMPTY_EFFORT,
    stepId: step.id,
    kind: step.kind,
    conceptId: conceptOf(step),
    ...(step.kind === 'debrief' ? { rubricScore: 1 } : {}),
  }));
}

describe('LearningStore', () => {
  let ctx: TestDbContext;
  let store: LearningStore;
  let progress: ProgressStore;
  const mission = W0_MISSIONS[0] as Mission;

  beforeEach(async () => {
    ctx = provideTestDb();
    progress = TestBed.inject(ProgressStore);
    store = TestBed.inject(LearningStore);
    await progress.load();
    await progress.createProfile('ghost');
    await store.load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  it('saves a completed mission, awards XP and schedules its concepts', async () => {
    const result = await store.completeMission(mission, cleanRun(mission));
    expect(result.score).toBe(1);
    expect(result.isReplay).toBe(false);
    expect(progress.profile()?.xp).toBe(result.xpEarned);
    expect(store.completedMissionIds().has(mission.id)).toBe(true);

    const saved = await ctx.db.lessons.get(mission.id);
    expect(saved).toMatchObject({ status: 'completed', bestScore: 1, attempts: 1, hintsUsed: 0 });
    const cards = await ctx.db.reviewCards.toArray();
    expect(cards.map((c) => c.conceptId).sort()).toEqual(['w0-binary', 'w0-hex']);
    expect(store.dueCards()).toEqual([]);
  });

  it('makes reviews due once time passes', async () => {
    await store.completeMission(mission, cleanRun(mission));
    ctx.clock.now = new Date(ctx.clock.now.getTime() + DAY_MS);
    store.refreshClock();
    expect(store.dueCards()).toHaveLength(2);
  });

  it('pays less on replays, keeps the best score and does not push reviews away', async () => {
    const first = await store.completeMission(mission, cleanRun(mission));
    const cardsBefore = await ctx.db.reviewCards.toArray();
    const replay = await store.completeMission(mission, cleanRun(mission));
    expect(replay.isReplay).toBe(true);
    expect(replay.xpEarned).toBeLessThan(first.xpEarned);
    expect(await ctx.db.reviewCards.toArray()).toEqual(cardsBefore);
    expect((await ctx.db.lessons.get(mission.id))?.attempts).toBe(2);
  });

  it('brings a concept back soon when its answer was revealed', async () => {
    await store.completeMission(mission, cleanRun(mission));
    const struggled = cleanRun(mission).map((o) =>
      o.stepId === 'q-hex-c0' ? { ...o, hintsShown: 3, wrongAttempts: 2, revealed: true } : o,
    );
    await store.completeMission(mission, struggled);
    const hex = await ctx.db.reviewCards.get('w0-hex');
    expect(hex?.reps).toBe(0);
    expect(Date.parse(hex?.dueAt ?? '') - ctx.clock.now.getTime()).toBeLessThan(DAY_MS);
  });

  it('records a review and rewards successful recall', async () => {
    await store.completeMission(mission, cleanRun(mission));
    const xp = progress.profile()?.xp ?? 0;
    const card = await store.recordReview('w0-binary', 5);
    expect(card.reps).toBe(2);
    expect(progress.profile()?.xp).toBe(xp + 5);
    await store.recordReview('w0-binary', 1);
    expect(progress.profile()?.xp).toBe(xp + 5);
  });

  it('pays the mastery bonus once and unlocks the next world', async () => {
    const failed = await store.recordMasteryAttempt('w0', 0.6);
    expect(failed).toEqual({ score: 0.6, passed: false, xpEarned: 0 });
    expect(progress.worlds()[1]?.unlocked).toBe(false);

    const passed = await store.recordMasteryAttempt('w0', 0.9);
    expect(passed.xpEarned).toBe(100);
    expect(progress.worlds()[1]?.unlocked).toBe(true);

    expect((await store.recordMasteryAttempt('w0', 1)).xpEarned).toBe(0);
  });

  it('reloads saved progress', async () => {
    await store.completeMission(mission, cleanRun(mission));
    const fresh = TestBed.runInInjectionContext(() => new LearningStore());
    await fresh.load();
    expect(fresh.completedMissionIds().has(mission.id)).toBe(true);
    expect(fresh.cards()).toHaveLength(2);
  });
});
