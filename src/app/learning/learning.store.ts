import { Injectable, computed, inject, signal } from '@angular/core';
import { MASTERY_THRESHOLD, WorldId } from '../content/worlds';
import { LessonProgress, ReviewCard } from '../core/progress/progress.model';
import { ProgressStore } from '../core/progress/progress.store';
import { CLOCK, NETOPS_DB } from '../core/storage/netops-db';
import { Mission } from './mission.model';
import { MissionResult, StepOutcome, summarizeMission } from './mission-flow';
import { MASTERY_XP, REVIEW_XP } from './scoring';
import { RecallQuality, isDue, nextDueAt, scheduleReview } from './srs';

export interface MissionCompletion extends MissionResult {
  readonly isReplay: boolean;
  readonly previousBest: number;
}

export interface MasteryAttempt {
  readonly score: number;
  readonly passed: boolean;
  readonly xpEarned: number;
}

/**
 * Lesson progress and spaced-review cards. Like ProgressStore, every write reaches IndexedDB
 * before signals change, so the UI never shows progress that was not saved.
 */
@Injectable({ providedIn: 'root' })
export class LearningStore {
  private readonly db = inject(NETOPS_DB);
  private readonly now = inject(CLOCK);
  private readonly progress = inject(ProgressStore);

  private readonly lessonsState = signal<ReadonlyMap<string, LessonProgress>>(new Map());
  private readonly cardsState = signal<ReadonlyMap<string, ReviewCard>>(new Map());
  /** Bumped on every write and by `refreshClock`, so time-based computeds re-evaluate. */
  private readonly tick = signal(0);

  readonly lessons = this.lessonsState.asReadonly();
  readonly cards = computed(() => [...this.cardsState().values()]);
  readonly completedMissionIds = computed(
    () =>
      new Set(
        [...this.lessonsState().values()]
          .filter((l) => l.status === 'completed')
          .map((l) => l.lessonId),
      ),
  );
  readonly dueCards = computed(() => {
    this.tick();
    const now = this.now();
    return this.cards().filter((card) => isDue(card, now));
  });
  readonly nextReviewAt = computed(() => nextDueAt(this.cards()));

  /** Loads lessons and review cards. Never throws: ProgressStore already reports storage errors. */
  async load(): Promise<void> {
    try {
      const [lessons, cards] = await Promise.all([
        this.db.lessons.toArray(),
        this.db.reviewCards.toArray(),
      ]);
      this.lessonsState.set(new Map(lessons.map((l) => [l.lessonId, l])));
      this.cardsState.set(new Map(cards.map((c) => [c.conceptId, c])));
    } catch (error) {
      console.error('[LearningStore] Failed to load lessons', error);
      this.lessonsState.set(new Map());
      this.cardsState.set(new Map());
    }
    this.refreshClock();
  }

  refreshClock(): void {
    this.tick.update((t) => t + 1);
  }

  /**
   * Saves a finished mission: best score, attempts, hints and a review card per concept practised.
   * A concept that already has a card keeps its schedule unless this run went worse, so replaying
   * an easy mission cannot push reviews further away.
   */
  async completeMission(
    mission: Mission,
    outcomes: readonly StepOutcome[],
  ): Promise<MissionCompletion> {
    const previous = this.lessonsState().get(mission.id);
    const isReplay = previous?.status === 'completed';
    const result = summarizeMission(mission, outcomes, isReplay);
    const now = this.now();

    const lesson: LessonProgress = {
      lessonId: mission.id,
      worldId: mission.worldId,
      status: 'completed',
      bestScore: Math.max(previous?.bestScore ?? 0, result.score),
      attempts: (previous?.attempts ?? 0) + 1,
      hintsUsed: (previous?.hintsUsed ?? 0) + result.hintsUsed,
      updatedAt: now.toISOString(),
    };
    const cards: ReviewCard[] = [];
    for (const [conceptId, quality] of result.concepts) {
      const existing = this.cardsState().get(conceptId);
      if (existing && quality >= 3) continue;
      cards.push(scheduleReview(existing, conceptId, quality, now));
    }

    await this.db.transaction('rw', [this.db.lessons, this.db.reviewCards], async () => {
      await this.db.lessons.put(lesson);
      if (cards.length > 0) await this.db.reviewCards.bulkPut(cards);
    });
    this.lessonsState.update((m) => new Map(m).set(lesson.lessonId, lesson));
    this.putCards(cards);
    if (result.xpEarned > 0) await this.progress.awardXp(result.xpEarned);

    return { ...result, isReplay, previousBest: previous?.bestScore ?? 0 };
  }

  /** Records one spaced-review answer and reschedules the concept. Successful recall earns XP. */
  async recordReview(conceptId: string, quality: RecallQuality): Promise<ReviewCard> {
    const card = scheduleReview(this.cardsState().get(conceptId), conceptId, quality, this.now());
    await this.db.reviewCards.put(card);
    this.putCards([card]);
    if (quality >= 3) await this.progress.awardXp(REVIEW_XP);
    return card;
  }

  /**
   * Records a mastery check. The world's best score is kept; the bonus XP is paid only the first
   * time the world crosses the mastery threshold.
   */
  async recordMasteryAttempt(worldId: WorldId, score: number): Promise<MasteryAttempt> {
    const wasMastered =
      this.progress.worlds().find((w) => w.world.id === worldId)?.mastered ?? false;
    await this.progress.recordWorldMastery(worldId, score);
    const passed = score >= MASTERY_THRESHOLD;
    const xpEarned = passed && !wasMastered ? MASTERY_XP : 0;
    if (xpEarned > 0) await this.progress.awardXp(xpEarned);
    return { score, passed, xpEarned };
  }

  private putCards(cards: readonly ReviewCard[]): void {
    if (cards.length === 0) return;
    this.cardsState.update((m) => {
      const next = new Map(m);
      for (const card of cards) next.set(card.conceptId, card);
      return next;
    });
    this.refreshClock();
  }
}
