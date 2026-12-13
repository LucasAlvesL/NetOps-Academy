import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { Hints } from '../../../learning/mission.model';
import { nextHintCost } from '../../../learning/scoring';
import { RichText } from '../../../shared/ui/rich-text';

/**
 * Three hints, each more specific and more expensive. The full solution stays locked until the
 * student has used every hint and made real attempts.
 */
@Component({
  selector: 'app-hint-ladder',
  imports: [RichText],
  template: `
    <section class="hints" aria-label="Hints">
      <div aria-live="polite">
        @for (hint of visible(); track $index) {
          <p class="hint">
            <span class="badge badge-muted">Hint {{ $index + 1 }}</span>
            <app-rich-text [text]="hint" />
          </p>
        }
      </div>
      <div class="actions">
        @if (cost(); as cost) {
          <button type="button" class="btn" (click)="shown.set(shown() + 1)">
            {{ shown() === 0 ? 'Need a hint?' : 'Another hint' }}
            <span class="cost">−{{ cost }} XP</span>
          </button>
        }
        @if (revealable()) {
          <button
            type="button"
            class="btn btn-danger"
            [disabled]="!revealAllowed()"
            [attr.aria-describedby]="revealAllowed() ? null : noteId"
            (click)="reveal.emit()"
          >
            Show the solution (0 XP)
          </button>
        }
      </div>
      @if (revealable() && !revealAllowed()) {
        <p class="muted note" [id]="noteId">
          The solution unlocks after all three hints and two attempts. Struggling a little is how it
          sticks.
        </p>
      }
    </section>
  `,
  styles: `
    .hints {
      display: grid;
      gap: var(--space-2);
    }
    .hint {
      display: flex;
      gap: var(--space-3);
      align-items: baseline;
      padding: var(--space-3);
      border-left: 3px solid var(--color-warning);
      border-radius: var(--radius-sm);
      background: var(--color-surface-2);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
    .cost {
      color: var(--color-warning);
      font-family: var(--font-mono);
      font-size: 0.85rem;
    }
    .note {
      font-size: 0.9rem;
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HintLadder {
  private static counter = 0;

  readonly hints = input.required<Hints>();
  readonly shown = model(0);
  /** Show the reveal button at all (false in practice items that have no full solution). */
  readonly revealable = input(true);
  readonly revealAllowed = input(false);
  readonly reveal = output();

  protected readonly noteId = `reveal-note-${HintLadder.counter++}`;
  protected readonly visible = computed(() => this.hints().slice(0, this.shown()));
  protected readonly cost = computed(() => nextHintCost(this.shown()));
}
