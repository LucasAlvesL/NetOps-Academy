import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { checkAnswer, correctAnswerText } from '../../../learning/answers';
import { QuestionStep } from '../../../learning/mission.model';
import { canReveal } from '../../../learning/scoring';
import { RichText } from '../../../shared/ui/rich-text';
import { AnswerInput } from '../ui/answer-input';
import { HintLadder } from '../ui/hint-ladder';
import { StepResult } from './step-result';

/**
 * A practice question. In `practice` mode the student retries with hints until solved (or earns
 * the reveal). In `quiz` mode, used by mastery checks, there are no hints and one attempt.
 */
@Component({
  selector: 'app-question-step',
  imports: [AnswerInput, HintLadder, RichText],
  template: `
    <article class="step">
      <p class="eyebrow">{{ mode() === 'quiz' ? 'Mastery check' : 'Practice' }}</p>
      <p class="step-prompt"><app-rich-text [text]="step().prompt" /></p>

      <app-answer-input
        [spec]="step().answer"
        [disabled]="finished()"
        [(value)]="value"
        (submitted)="check()"
      />

      @if (feedback(); as f) {
        <p
          class="feedback"
          [class.feedback-error]="!f.ok"
          [class.feedback-info]="f.ok"
          role="status"
        >
          {{ f.text }}
        </p>
      }

      @if (finished()) {
        <div
          class="feedback"
          [class.feedback-success]="solved()"
          [class.feedback-error]="!solved()"
        >
          <span class="feedback-title">
            @if (solved()) {
              Correct.
            } @else {
              The answer: {{ answerText() }}
            }
          </span>
          <app-rich-text [text]="step().explanation" />
        </div>
        <div class="step-actions">
          <button type="button" class="btn btn-primary" (click)="finish()">Continue</button>
        </div>
      } @else {
        <div class="step-actions">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="!value().trim()"
            (click)="check()"
          >
            Check answer
          </button>
          @if (wrongAttempts() > 0 && mode() === 'practice') {
            <span class="muted">Attempts: {{ wrongAttempts() }}</span>
          }
        </div>
        @if (mode() === 'practice') {
          <app-hint-ladder
            [hints]="step().hints"
            [(shown)]="hintsShown"
            [revealAllowed]="revealAllowed()"
            (reveal)="reveal()"
          />
        }
      }
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionStepView {
  readonly step = input.required<QuestionStep>();
  readonly mode = input<'practice' | 'quiz'>('practice');
  readonly done = output<StepResult>();

  protected readonly value = signal('');
  protected readonly hintsShown = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly revealed = signal(false);
  protected readonly solved = signal(false);
  protected readonly feedback = signal<{ ok: boolean; text: string } | null>(null);

  protected readonly finished = computed(
    () => this.solved() || this.revealed() || (this.mode() === 'quiz' && this.wrongAttempts() > 0),
  );
  protected readonly revealAllowed = computed(() =>
    canReveal({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: false,
    }),
  );
  protected readonly answerText = computed(() => correctAnswerText(this.step().answer));

  protected check(): void {
    if (this.finished()) return;
    const result = checkAnswer(this.step().answer, this.value());
    if (result.invalid) {
      this.feedback.set({ ok: true, text: result.feedback ?? 'Enter an answer first.' });
      return;
    }
    if (result.correct) {
      this.solved.set(true);
      this.feedback.set(null);
      return;
    }
    this.wrongAttempts.update((n) => n + 1);
    this.feedback.set({
      ok: false,
      text:
        result.feedback ??
        (this.mode() === 'quiz'
          ? 'Not correct.'
          : 'Not quite. Check your reasoning step by step and try again.'),
    });
  }

  protected reveal(): void {
    if (!this.revealAllowed()) return;
    this.revealed.set(true);
    this.feedback.set(null);
  }

  protected finish(): void {
    this.done.emit({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: this.revealed(),
      firstTry: this.solved() && this.wrongAttempts() === 0 && this.hintsShown() === 0,
    });
  }
}
