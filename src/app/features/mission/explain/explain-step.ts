import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { needsInteraction } from '../../../learning/explain';
import { ExplainStep } from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';
import { NO_EFFORT, StepResult } from '../steps/step-result';
import {
  BitsWidgetView,
  HeaderWidgetView,
  PacketWalkWidgetView,
  SubnetWidgetView,
  TableWidgetView,
} from './explain-widgets';
import { ScenarioWidgetView } from './scenario-widget';

/**
 * Teaches one idea per card. Continue unlocks once the student has played with the card's widget
 * and answered its quick check; wrong picks only show feedback (they are counted, lightly).
 */
@Component({
  selector: 'app-explain-step',
  imports: [
    RichText,
    ScenarioWidgetView,
    BitsWidgetView,
    SubnetWidgetView,
    PacketWalkWidgetView,
    HeaderWidgetView,
    TableWidgetView,
  ],
  templateUrl: './explain-step.html',
  styleUrl: './explain-step.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExplainStepView {
  readonly step = input.required<ExplainStep>();
  readonly done = output<StepResult>();

  protected readonly index = signal(0);
  protected readonly card = computed(() => this.step().cards[this.index()]);
  /** A one-element list keyed by index, so widgets are recreated for each card. */
  protected readonly cards = computed(() => {
    const card = this.card();
    return card ? [{ key: this.index(), card }] : [];
  });
  protected readonly isLast = computed(() => this.index() >= this.step().cards.length - 1);

  protected readonly played = signal(false);
  protected readonly picked = signal<string | null>(null);
  protected readonly wrongPicks = signal<ReadonlySet<string>>(new Set());
  private wrongTotal = 0;

  protected readonly checkPassed = computed(() => {
    const check = this.card()?.check;
    return !check || this.picked() === check.correct;
  });
  protected readonly widgetDone = computed(
    () => this.played() || !needsInteraction(this.card()?.widget),
  );
  protected readonly canContinue = computed(() => this.checkPassed() && this.widgetDone());
  protected readonly feedback = computed(() => {
    const check = this.card()?.check;
    const picked = this.picked();
    if (!check || !picked || picked === check.correct) return null;
    return check.options.find((o) => o.id === picked)?.feedback ?? 'Not quite. Try another one.';
  });

  protected pick(id: string): void {
    const check = this.card()?.check;
    if (!check || this.checkPassed()) return;
    this.picked.set(id);
    if (id !== check.correct && !this.wrongPicks().has(id)) {
      this.wrongTotal += 1;
      this.wrongPicks.update((set) => new Set(set).add(id));
    }
  }

  protected next(): void {
    if (!this.canContinue()) return;
    if (this.isLast()) {
      this.done.emit({ ...NO_EFFORT, wrongAttempts: this.wrongTotal });
      return;
    }
    this.index.update((i) => i + 1);
    this.played.set(false);
    this.picked.set(null);
    this.wrongPicks.set(new Set());
  }
}
