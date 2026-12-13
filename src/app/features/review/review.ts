import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONCEPTS_BY_ID } from '../../content/catalog';
import { CLOCK } from '../../core/storage/netops-db';
import { LearningStore } from '../../learning/learning.store';
import { recallQuality } from '../../learning/mission-flow';
import { ReviewItem, buildReviewSession } from '../../learning/quiz';
import { QuestionStepView } from '../mission/steps/question-step';
import { StepResult } from '../mission/steps/step-result';

/**
 * Spaced review: concepts come back just as they are about to be forgotten. Each answer
 * reschedules its concept: easy recall pushes it further out, a struggle brings it back soon.
 */
@Component({
  selector: 'app-review',
  imports: [DatePipe, RouterLink, QuestionStepView],
  template: `
    <header>
      <p class="eyebrow">Spaced review</p>
      <h1>Review</h1>
      <p class="lead muted">
        Short, mixed recall of what you already learned. Hints are allowed, but recalling unaided
        keeps a concept away longest.
      </p>
    </header>

    @if (items().length === 0) {
      <section class="panel">
        <h2>Nothing is due</h2>
        @if (learning.nextReviewAt(); as next) {
          <p>Your next review is due {{ next | date: 'medium' }}. Come back then.</p>
        } @else {
          <p>Complete a mission to start your review deck.</p>
        }
        <a class="btn btn-primary" routerLink="/">Back to the campaign</a>
      </section>
    } @else if (index() < items().length) {
      <p class="muted" role="status">Card {{ index() + 1 }} of {{ items().length }}</p>
      <section class="panel">
        @for (item of current(); track item.card.id) {
          <app-question-step [step]="item.question" (done)="answered(item, $event)" />
        }
        @if (saveError()) {
          <p class="status status-error" role="alert">This answer could not be saved. Try again.</p>
        }
      </section>
    } @else {
      <section class="panel">
        <h2>Session complete</h2>
        <p>
          You recalled {{ recalled() }} of {{ items().length }} concepts. Each one is rescheduled
          based on how it went.
        </p>
        <a class="btn btn-primary" routerLink="/">Back to the campaign</a>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-4);
    }
    .lead {
      max-width: 44rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewPage {
  protected readonly learning = inject(LearningStore);
  private readonly now = inject(CLOCK);

  /** Snapshot taken when the page opens, so cards do not reshuffle while the student answers. */
  protected readonly items = signal<readonly ReviewItem[]>(
    buildReviewSession(this.learning.cards(), CONCEPTS_BY_ID, this.now()),
  );
  protected readonly index = signal(0);
  protected readonly recalled = signal(0);
  protected readonly saveError = signal(false);
  protected readonly current = computed(() => {
    const item = this.items()[this.index()];
    return item ? [item] : [];
  });

  protected async answered(item: ReviewItem, result: StepResult): Promise<void> {
    const quality = recallQuality(result);
    try {
      await this.learning.recordReview(item.card.conceptId, quality);
    } catch (error) {
      console.error('[ReviewPage] Could not save the review', error);
      this.saveError.set(true);
      return;
    }
    this.saveError.set(false);
    if (quality >= 3) this.recalled.update((n) => n + 1);
    this.index.update((i) => i + 1);
  }
}
