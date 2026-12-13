import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONCEPTS_BY_ID, conceptsForWorld, missionsForWorld } from '../../content/catalog';
import { MASTERY_THRESHOLD, WORLDS, findWorld } from '../../content/worlds';
import { LearningStore, MasteryAttempt } from '../../learning/learning.store';
import { QuestionStep } from '../../learning/mission.model';
import { buildMasteryQuiz } from '../../learning/quiz';
import { QuestionStepView } from '../mission/steps/question-step';
import { StepResult } from '../mission/steps/step-result';

type Phase = 'intro' | 'quiz' | 'saving' | 'result';

/**
 * The mastery gate. A mixed quiz over the whole world, with no hints and one attempt per question.
 * Reaching the threshold unlocks the next world.
 */
@Component({
  selector: 'app-mastery-check',
  imports: [PercentPipe, RouterLink, QuestionStepView],
  templateUrl: './mastery-check.html',
  styles: `
    :host {
      display: grid;
      gap: var(--space-4);
    }
    .back {
      font-weight: 600;
      text-decoration: none;
      width: fit-content;
    }
    .rules {
      margin: 0 0 var(--space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MasteryCheck {
  private readonly learning = inject(LearningStore);

  /** Bound from the `:worldId` route parameter. */
  readonly worldId = input.required<string>();

  protected readonly threshold = MASTERY_THRESHOLD;
  protected readonly world = computed(() => findWorld(this.worldId()));
  protected readonly nextWorld = computed(() => {
    const world = this.world();
    return world ? WORLDS[world.index + 1] : undefined;
  });
  protected readonly missions = computed(() => {
    const world = this.world();
    return world ? missionsForWorld(world.id) : [];
  });
  /** Anyone can take the check; before finishing the missions it is a "test out". */
  protected readonly ready = computed(() => this.missions().length > 0);
  protected readonly testingOut = computed(() => {
    const done = this.learning.completedMissionIds();
    return !this.missions().every((m) => done.has(m.id));
  });

  protected readonly phase = signal<Phase>('intro');
  protected readonly questions = signal<readonly QuestionStep[]>([]);
  protected readonly index = signal(0);
  protected readonly correct = signal(0);
  private readonly missedConcepts = signal<ReadonlySet<string>>(new Set());
  protected readonly attempt = signal<MasteryAttempt | null>(null);
  protected readonly saveError = signal(false);

  protected readonly current = computed(() => {
    const question = this.questions()[this.index()];
    return question ? [question] : [];
  });
  protected readonly missedTitles = computed(() =>
    [...this.missedConcepts()].map((id) => CONCEPTS_BY_ID.get(id)?.title ?? id),
  );

  protected start(): void {
    const world = this.world();
    if (!world || !this.ready()) return;
    const seed = Math.floor(Math.random() * 0x7fffffff);
    this.questions.set(buildMasteryQuiz(conceptsForWorld(world.id), this.missions(), seed));
    this.index.set(0);
    this.correct.set(0);
    this.missedConcepts.set(new Set());
    this.attempt.set(null);
    this.phase.set('quiz');
  }

  protected answered(question: QuestionStep, result: StepResult): void {
    if (result.firstTry) {
      this.correct.update((n) => n + 1);
    } else {
      this.missedConcepts.update((set) => new Set(set).add(question.conceptId));
    }
    if (this.index() + 1 < this.questions().length) {
      this.index.update((i) => i + 1);
    } else {
      void this.finish();
    }
  }

  protected async finish(): Promise<void> {
    const world = this.world();
    if (!world) return;
    this.phase.set('saving');
    this.saveError.set(false);
    try {
      const score = this.correct() / Math.max(this.questions().length, 1);
      this.attempt.set(await this.learning.recordMasteryAttempt(world.id, score));
      this.phase.set('result');
    } catch (error) {
      console.error('[MasteryCheck] Could not save the result', error);
      this.saveError.set(true);
    }
  }
}
