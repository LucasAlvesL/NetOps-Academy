import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { checkAnswer, correctAnswerText } from '../../../learning/answers';
import { WorkedExampleStep } from '../../../learning/mission.model';
import { canReveal } from '../../../learning/scoring';
import { RichText } from '../../../shared/ui/rich-text';
import { AnswerInput } from '../ui/answer-input';
import { HintLadder } from '../ui/hint-ladder';
import { StepResult } from './step-result';

/**
 * Faded worked example: the first lines are solved and explained, then the student fills in the
 * remaining ones, one at a time. Later lines stay hidden until the current one is done.
 */
@Component({
  selector: 'app-worked-example-step',
  imports: [AnswerInput, HintLadder, RichText],
  template: `
    <article class="step">
      <p class="eyebrow">Worked example</p>
      <h2 class="step-title">{{ step().title }}</h2>
      <p><app-rich-text [text]="step().problem" /></p>

      <ol class="lines">
        @for (line of step().lines; track $index; let i = $index) {
          @if (i <= current()) {
            <li [class.blank]="line.kind === 'blank'">
              @if (line.kind === 'shown') {
                <code class="line-text">{{ line.text }}</code>
              } @else if (i < current()) {
                <span><app-rich-text [text]="line.prompt" /></span>
                <code class="line-text solved">{{ answerFor(i) }}</code>
              } @else {
                <p class="blank-prompt">
                  <span class="badge badge-accent">Your turn</span>
                  <app-rich-text [text]="line.prompt" />
                </p>
                <div class="step-actions">
                  <app-answer-input
                    [spec]="line.answer"
                    [label]="line.prompt"
                    [(value)]="value"
                    (submitted)="check()"
                  />
                  <button
                    type="button"
                    class="btn btn-primary"
                    [disabled]="!value().trim()"
                    (click)="check()"
                  >
                    Check
                  </button>
                </div>
              }
              @if (line.why && (line.kind === 'shown' || i < current())) {
                <span class="why muted">{{ line.why }}</span>
              }
            </li>
          }
        }
      </ol>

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

      @if (complete()) {
        <p class="feedback feedback-success" role="status">
          <span class="feedback-title">Example complete.</span>
          You did the last steps yourself. Next you will do a whole one alone.
        </p>
        <div class="step-actions">
          <button type="button" class="btn btn-primary" (click)="finish()">Continue</button>
        </div>
      } @else {
        <app-hint-ladder
          [hints]="step().hints"
          [(shown)]="hintsShown"
          [revealAllowed]="revealAllowed()"
          (reveal)="reveal()"
        />
      }
    </article>
  `,
  styles: `
    .lines {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding-left: var(--space-6);
    }
    li {
      display: grid;
      gap: var(--space-1);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-sm);
      background: var(--color-surface-2);
    }
    li.blank {
      border: 1px dashed var(--color-accent);
    }
    .line-text {
      font-size: 1rem;
    }
    .solved {
      color: var(--color-success);
    }
    .blank-prompt {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: baseline;
      font-weight: 600;
    }
    .why {
      font-size: 0.9rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkedExampleStepView {
  readonly step = input.required<WorkedExampleStep>();
  readonly done = output<StepResult>();

  private readonly blanksDone = signal(0);
  /** Index of the blank being worked on; lines.length once every blank is done. */
  protected readonly current = computed(() => {
    const lines = this.step().lines;
    let blanks = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i]?.kind !== 'blank') continue;
      if (blanks === this.blanksDone()) return i;
      blanks++;
    }
    return lines.length;
  });
  protected readonly value = signal('');
  protected readonly hintsShown = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly revealed = signal(false);
  protected readonly feedback = signal<{ ok: boolean; text: string } | null>(null);

  protected readonly complete = computed(() => this.current() >= this.step().lines.length);
  protected readonly revealAllowed = computed(() =>
    canReveal({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: false,
    }),
  );

  protected answerFor(index: number): string {
    const line = this.step().lines[index];
    return line?.kind === 'blank' ? correctAnswerText(line.answer) : '';
  }

  protected check(): void {
    const line = this.step().lines[this.current()];
    if (line?.kind !== 'blank') return;
    const result = checkAnswer(line.answer, this.value());
    if (result.invalid) {
      this.feedback.set({ ok: true, text: result.feedback ?? 'Enter an answer first.' });
    } else if (result.correct) {
      this.feedback.set(null);
      this.nextBlank();
    } else {
      this.wrongAttempts.update((n) => n + 1);
      this.feedback.set({
        ok: false,
        text: result.feedback ?? 'Not quite. Compare with the lines above and try again.',
      });
    }
  }

  /** Fills in the current blank. The whole example then earns no XP. */
  protected reveal(): void {
    if (!this.revealAllowed()) return;
    this.revealed.set(true);
    this.feedback.set(null);
    this.nextBlank();
  }

  protected finish(): void {
    this.done.emit({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: this.revealed(),
    });
  }

  private nextBlank(): void {
    this.blanksDone.update((n) => n + 1);
    this.value.set('');
  }
}
