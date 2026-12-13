import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BriefingStep } from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';
import { NO_EFFORT, StepResult } from './step-result';

@Component({
  selector: 'app-briefing-step',
  imports: [RichText],
  template: `
    <article class="step">
      <p class="eyebrow">Briefing</p>
      <h2 class="step-title">{{ step().title }}</h2>
      @for (paragraph of step().paragraphs; track $index) {
        <p><app-rich-text [text]="paragraph" /></p>
      }
      <div class="step-actions">
        <button type="button" class="btn btn-primary" (click)="done.emit(result)">
          Accept mission
        </button>
      </div>
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BriefingStepView {
  readonly step = input.required<BriefingStep>();
  readonly done = output<StepResult>();
  protected readonly result = NO_EFFORT;
}
