import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RankInfo } from '../../core/progress/ranks';

/** Accessible progress bar showing XP toward the next rank. */
@Component({
  selector: 'app-xp-bar',
  template: `
    <div class="labels">
      <span class="rank">{{ rank().title }}</span>
      <span class="muted mono">
        @if (rank().next; as next) {
          {{ xp() }} / {{ next.minXp }} XP → {{ next.title }}
        } @else {
          {{ xp() }} XP · top rank
        }
      </span>
    </div>
    <div
      class="track"
      role="progressbar"
      aria-label="Progress to next rank"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="percent()"
    >
      <div class="fill" [style.width.%]="percent()"></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .labels {
      display: flex;
      justify-content: space-between;
      gap: var(--space-4);
      margin-bottom: var(--space-2);
    }
    .rank {
      font-weight: 700;
    }
    .track {
      height: 0.6rem;
      border-radius: 999px;
      background: var(--color-surface-2);
      border: 1px solid var(--color-border);
      overflow: hidden;
    }
    .fill {
      height: 100%;
      background: linear-gradient(90deg, var(--color-accent-strong), var(--color-accent));
      transition: width var(--transition);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class XpBar {
  readonly rank = input.required<RankInfo>();
  readonly xp = input.required<number>();

  protected readonly percent = computed(() => Math.round(this.rank().progress * 100));
}
