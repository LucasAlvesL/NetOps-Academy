import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ProgressStore } from './core/progress/progress.store';
import { ThemeService } from './core/theme/theme.service';
import { LearningStore } from './learning/learning.store';
import { Icon } from './shared/ui/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(ProgressStore);
  protected readonly learning = inject(LearningStore);
  protected readonly theme = inject(ThemeService);

  constructor() {
    // Reviews fall due as time passes; re-check on every navigation so the badge stays current.
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.learning.refreshClock());
  }
}
