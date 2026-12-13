import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { PredictStep } from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';
import { AnswerInput } from '../ui/answer-input';
import { NO_EFFORT, StepResult } from './step-result';

type Confidence = 'guess' | 'think' | 'sure';

/**
 * Predict before being taught. The student commits to an answer and a confidence level; being
 * wrong costs nothing. Confident-but-wrong is called out, because that surprise is what makes
 * the explanation stick.
 */
@Component({
  selector: 'app-predict-step',
  imports: [AnswerInput, RichText],
  template: `
    <article class="step">
      <p class="eyebrow">Predict first</p>
      <p class="step-prompt"><app-rich-text [text]="step().prompt" /></p>

      <app-answer-input
        [spec]="spec()"
        label="Your prediction"
        [disabled]="committed()"
        [(value)]="choice"
      />

      @if (!committed()) {
        <fieldset class="confidence">
          <legend>How sure are you?</legend>
          @for (level of levels; track level.id) {
            <button
              type="button"
              class="btn"
              [class.btn-primary]="confidence() === level.id"
              [attr.aria-pressed]="confidence() === level.id"
              (click)="confidence.set(level.id)"
            >
              {{ level.label }}
            </button>
          }
        </fieldset>
        <div class="step-actions">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="!choice() || !confidence()"
            (click)="committed.set(true)"
          >
            Lock in my prediction
          </button>
          <span class="muted">No XP is lost for a wrong prediction.</span>
        </div>
      } @else {
        <div
          class="feedback"
          [class.feedback-success]="correct()"
          [class.feedback-info]="!correct()"
          role="status"
        >
          <span class="feedback-title">
            @if (correct()) {
              Your prediction was right.
            } @else if (confidence() === 'sure') {
              Confident, and wrong: the best moment to learn. Note what surprised you.
            } @else {
              Not this time, and that is fine. Here is what really happens.
            }
          </span>
          <app-rich-text [text]="step().reveal" />
        </div>
        <div class="step-actions">
          <button type="button" class="btn btn-primary" (click)="finish()">Continue</button>
        </div>
      }
    </article>
  `,
  styles: `
    .confidence {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      float: left;
      margin-right: var(--space-3);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PredictStepView {
  readonly step = input.required<PredictStep>();
  readonly done = output<StepResult>();

  protected readonly levels: readonly { id: Confidence; label: string }[] = [
    { id: 'guess', label: 'Guessing' },
    { id: 'think', label: 'Fairly sure' },
    { id: 'sure', label: 'Certain' },
  ];
  protected readonly choice = signal('');
  protected readonly confidence = signal<Confidence | null>(null);
  protected readonly committed = signal(false);
  protected readonly spec = computed(() => ({
    type: 'choice' as const,
    options: this.step().options,
    correct: this.step().correct,
  }));
  protected readonly correct = computed(() => this.choice() === this.step().correct);

  protected finish(): void {
    this.done.emit({ ...NO_EFFORT, predictedCorrectly: this.correct() });
  }
}
