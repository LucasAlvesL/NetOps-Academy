import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MASTERY_THRESHOLD } from '../../content/worlds';
import { ProgressStore } from '../../core/progress/progress.store';
import { XpBar } from '../../shared/ui/xp-bar';

@Component({
  selector: 'app-world-map',
  imports: [RouterLink, PercentPipe, XpBar],
  templateUrl: './world-map.html',
  styleUrl: './world-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldMap {
  protected readonly store = inject(ProgressStore);
  protected readonly threshold = MASTERY_THRESHOLD;

  /** The furthest unlocked world that is not yet mastered: the student's current objective. */
  protected readonly objective = computed(() =>
    this.store.worlds().find((entry) => entry.unlocked && !entry.mastered),
  );
}
