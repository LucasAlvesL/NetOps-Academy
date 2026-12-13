import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { DebriefResult, scoreExplanation } from '../../../learning/debrief';
import { DebriefStep } from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';
import { NO_EFFORT, StepResult } from './step-result';

export const MIN_EXPLANATION_LENGTH = 40;

/**
 * Explain it back. Writing the reasoning in your own words is one of the strongest ways to make
 * it stick. The keyword check is a rough guide; the model answer is what the student compares with.
 */
@Component({
  selector: 'app-debrief-step',
  imports: [RichText],
  template: `
    <article class="step">
      <p class="eyebrow">Debrief</p>
      <label class="step-prompt" for="debrief-text"
        ><app-rich-text [text]="step().prompt" plain
      /></label>
      <textarea
        id="debrief-text"
        rows="6"
        [value]="text()"
        [disabled]="result() !== null"
        (input)="onInput($event)"
        aria-describedby="debrief-help"
      ></textarea>
      <p id="debrief-help" class="muted help">
        At least {{ minLength }} characters. Write it as if a teammate will read it tomorrow. ({{
          text().trim().length
        }}/{{ minLength }})
      </p>

      @if (result(); as r) {
        <div class="feedback feedback-info" role="status">
          <span class="feedback-title"
            >Key ideas covered: {{ r.covered.length }} of {{ total() }}</span
          >
          <ul class="ideas">
            @for (idea of r.covered; track idea) {
              <li class="covered"><span aria-hidden="true">✓</span> {{ idea }}</li>
            }
            @for (idea of r.missed; track idea) {
              <li class="missed">
                <span aria-hidden="true">○</span> {{ idea }}
                <span class="visually-hidden">(not mentioned)</span>
              </li>
            }
          </ul>
        </div>
        <div class="feedback">
          <span class="feedback-title">An instructor's answer</span>
          <app-rich-text [text]="step().modelAnswer" />
        </div>
        <p class="muted">Compare it with yours. What did you leave out, and why?</p>
        <div class="step-actions">
          <button type="button" class="btn btn-primary" (click)="finish()">Finish mission</button>
        </div>
      } @else {
        <div class="step-actions">
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="!longEnough()"
            (click)="submit()"
          >
            Submit debrief
          </button>
        </div>
      }
    </article>
  `,
  styles: `
    textarea {
      width: 100%;
      padding: var(--space-3);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      background: var(--color-bg);
      color: var(--color-text);
      font: inherit;
      resize: vertical;
    }
    .help {
      margin: 0;
      font-size: 0.9rem;
    }
    .ideas {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .covered span[aria-hidden] {
      color: var(--color-success);
    }
    .missed {
      color: var(--color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DebriefStepView {
  readonly step = input.required<DebriefStep>();
  readonly done = output<StepResult>();

  protected readonly minLength = MIN_EXPLANATION_LENGTH;
  protected readonly text = signal('');
  protected readonly result = signal<DebriefResult | null>(null);
  protected readonly longEnough = computed(
    () => this.text().trim().length >= MIN_EXPLANATION_LENGTH,
  );
  protected readonly total = computed(() => this.step().rubric.length);

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }

  protected submit(): void {
    if (!this.longEnough()) return;
    this.result.set(scoreExplanation(this.text(), this.step().rubric));
  }

  protected finish(): void {
    this.done.emit({ ...NO_EFFORT, rubricScore: this.result()?.score ?? 0 });
  }
}
