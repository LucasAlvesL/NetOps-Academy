import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TimelineEvent, TimelineStep } from '../../../learning/mission.model';
import { canReveal } from '../../../learning/scoring';
import { checkTimeline, initialOrder, moveItem } from '../../../learning/timeline';
import { RichText } from '../../../shared/ui/rich-text';
import { HintLadder } from '../ui/hint-ladder';
import { StepResult } from './step-result';

/**
 * Incident timeline: the student puts shuffled events in order. Mouse users drag a card;
 * keyboard and touch users use the Move up / Move down buttons. Feedback counts the events in
 * place but never says which, so the student still has to reason about the sequence.
 */
@Component({
  selector: 'app-timeline-step',
  imports: [HintLadder, RichText],
  template: `
    <article class="step">
      <p class="eyebrow">Timeline</p>
      <p class="step-prompt"><app-rich-text [text]="step().prompt" /></p>
      <p class="muted" [id]="step().id + '-help'">
        Earliest at the top. Drag a card, or use its arrow buttons.
      </p>

      <ol class="timeline" [attr.aria-describedby]="step().id + '-help'">
        @for (event of ordered(); track event.id; let i = $index, last = $last) {
          <li
            class="timeline-item"
            [class.dragging]="dragFrom() === i"
            [class.drop-target]="dropAt() === i && dragFrom() !== i"
            [attr.draggable]="finished() ? null : 'true'"
            (dragstart)="onDragStart($event, i)"
            (dragover)="onDragOver($event, i)"
            (dragleave)="dropAt.set(null)"
            (drop)="onDrop($event, i)"
            (dragend)="clearDrag()"
          >
            <span class="timeline-pos" aria-hidden="true">{{ i + 1 }}</span>
            <span class="timeline-text">
              @if (finished() && event.time) {
                <time class="timeline-time">{{ event.time }}</time>
              }
              <app-rich-text [text]="event.text" />
            </span>
            @if (!finished()) {
              <span class="timeline-moves">
                <button
                  type="button"
                  class="btn"
                  [disabled]="i === 0"
                  [attr.aria-label]="'Move up: ' + event.text"
                  (click)="move(i, i - 1)"
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="btn"
                  [disabled]="last"
                  [attr.aria-label]="'Move down: ' + event.text"
                  (click)="move(i, i + 1)"
                >
                  ↓
                </button>
              </span>
            }
          </li>
        }
      </ol>
      <p class="visually-hidden" aria-live="polite">{{ announcement() }}</p>

      @if (feedback(); as text) {
        <p class="feedback feedback-error" role="status">{{ text }}</p>
      }

      @if (finished()) {
        <div
          class="feedback"
          [class.feedback-success]="solved()"
          [class.feedback-error]="!solved()"
        >
          <span class="feedback-title">
            {{ solved() ? 'Correct order.' : 'This is the correct order.' }}
          </span>
          <app-rich-text [text]="step().explanation" />
        </div>
        <div class="step-actions">
          <button type="button" class="btn btn-primary" (click)="finish()">Continue</button>
        </div>
      } @else {
        <div class="step-actions">
          <button type="button" class="btn btn-primary" (click)="check()">Check order</button>
          @if (wrongAttempts() > 0) {
            <span class="muted">Attempts: {{ wrongAttempts() }}</span>
          }
        </div>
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
    .timeline {
      list-style: none;
      margin: 0 0 1rem;
      padding: 0;
      display: grid;
      gap: 0.5rem;
    }
    .timeline-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.6rem 0.75rem;
      border: 1px solid var(--color-border-control);
      border-radius: 8px;
      background: var(--color-surface, transparent);
    }
    .timeline-item[draggable='true'] {
      cursor: grab;
    }
    .timeline-item.dragging {
      opacity: 0.5;
    }
    .timeline-item.drop-target {
      outline: 2px dashed var(--color-accent, currentColor);
    }
    .timeline-pos {
      font-variant-numeric: tabular-nums;
      min-width: 1.5rem;
      font-weight: 600;
    }
    .timeline-text {
      flex: 1;
    }
    .timeline-time {
      display: block;
      font-family: var(--font-mono, monospace);
      font-size: 0.85em;
      opacity: 0.8;
    }
    .timeline-moves {
      display: flex;
      gap: 0.25rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineStepView {
  readonly step = input.required<TimelineStep>();
  readonly done = output<StepResult>();

  private readonly order = signal<string[] | null>(null);
  protected readonly hintsShown = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly revealed = signal(false);
  protected readonly solved = signal(false);
  protected readonly feedback = signal<string | null>(null);
  protected readonly announcement = signal('');
  protected readonly dragFrom = signal<number | null>(null);
  protected readonly dropAt = signal<number | null>(null);

  protected readonly finished = computed(() => this.solved() || this.revealed());
  protected readonly revealAllowed = computed(() =>
    canReveal({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: false,
    }),
  );

  private readonly currentOrder = computed(() => this.order() ?? initialOrder(this.step()));

  protected readonly ordered = computed<readonly TimelineEvent[]>(() => {
    const byId = new Map(this.step().events.map((e) => [e.id, e]));
    const ids = this.revealed() ? this.step().events.map((e) => e.id) : this.currentOrder();
    return ids.flatMap((id) => byId.get(id) ?? []);
  });

  protected move(from: number, to: number): void {
    if (this.finished()) return;
    const next = moveItem(this.currentOrder(), from, to);
    this.order.set(next);
    this.feedback.set(null);
    const moved = this.ordered()[to];
    if (moved) {
      this.announcement.set(`Moved to position ${to + 1} of ${next.length}: ${moved.text}`);
    }
  }

  protected onDragStart(event: DragEvent, index: number): void {
    if (this.finished()) return;
    this.dragFrom.set(index);
    event.dataTransfer?.setData('text/plain', String(index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  protected onDragOver(event: DragEvent, index: number): void {
    if (this.dragFrom() === null) return;
    event.preventDefault();
    this.dropAt.set(index);
  }

  protected onDrop(event: DragEvent, index: number): void {
    event.preventDefault();
    const from = this.dragFrom();
    if (from !== null && from !== index) this.move(from, index);
    this.clearDrag();
  }

  protected clearDrag(): void {
    this.dragFrom.set(null);
    this.dropAt.set(null);
  }

  protected check(): void {
    if (this.finished()) return;
    const result = checkTimeline(this.step(), this.currentOrder());
    if (result.correct) {
      this.solved.set(true);
      this.feedback.set(null);
      return;
    }
    this.wrongAttempts.update((n) => n + 1);
    const total = this.step().events.length;
    this.feedback.set(
      `${result.inPlace} of ${total} events are in the right place. Think about what had to happen before each one.`,
    );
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
