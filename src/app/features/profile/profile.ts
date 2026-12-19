import { DatePipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LABS, MISSIONS } from '../../content/catalog';
import { BackupService } from '../../core/backup/backup.service';
import { LabProgressStore } from '../../core/labs/lab-progress.store';
import { ProgressStore } from '../../core/progress/progress.store';
import { RANKS } from '../../core/progress/ranks';
import { StoragePersistence } from '../../core/storage/storage-persistence';
import { ThemeChoice, ThemeService } from '../../core/theme/theme.service';
import { LearningStore } from '../../learning/learning.store';
import { Icon, IconName } from '../../shared/ui/icon';
import { XpBar } from '../../shared/ui/xp-bar';

interface StatusMessage {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

@Component({
  selector: 'app-profile',
  imports: [DatePipe, PercentPipe, RouterLink, XpBar, Icon],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  protected readonly store = inject(ProgressStore);
  protected readonly persistence = inject(StoragePersistence);
  protected readonly theme = inject(ThemeService);
  private readonly backup = inject(BackupService);
  protected readonly learning = inject(LearningStore);
  protected readonly labs = inject(LabProgressStore);
  private readonly router = inject(Router);

  protected readonly busy = signal(false);
  protected readonly message = signal<StatusMessage | null>(null);
  protected readonly confirmingReset = signal(false);

  protected readonly missionTotal = MISSIONS.length;
  protected readonly labTotal = LABS.length;
  protected readonly themes: readonly { value: ThemeChoice; label: string; icon: IconName }[] = [
    { value: 'system', label: 'System', icon: 'monitor' },
    { value: 'light', label: 'Light', icon: 'sun' },
    { value: 'dark', label: 'Dark', icon: 'moon' },
  ];

  /** Up to two letters for the avatar: "net-ops_7" → "NO". */
  protected readonly initials = computed(() => {
    const words = (this.store.profile()?.callsign ?? '').split(/[-_\s]+/).filter(Boolean);
    return words
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  });

  /** Every rank, marked reached / current / ahead, so the student sees what comes next. */
  protected readonly ranks = computed(() => {
    const current = this.store.rank().index;
    return RANKS.map((rank, i) => ({
      ...rank,
      state: i < current ? 'reached' : i === current ? 'current' : 'ahead',
    }));
  });

  constructor() {
    void this.persistence.refresh();
    void this.labs.load(); // only the Labs pages load it otherwise
  }

  protected setTheme(event: Event): void {
    this.theme.set((event.target as HTMLInputElement).value as ThemeChoice);
  }

  protected async protectStorage(): Promise<void> {
    const state = await this.persistence.request();
    this.message.set(
      state === 'persisted'
        ? { kind: 'success', text: 'This browser will now keep your progress.' }
        : {
            kind: 'error',
            text: 'The browser did not grant persistent storage. Export a backup regularly.',
          },
    );
  }

  protected async exportProgress(): Promise<void> {
    await this.run(async () => {
      await this.backup.downloadBackup();
      this.message.set({ kind: 'success', text: 'Backup downloaded. Keep it somewhere safe.' });
    });
  }

  protected async importProgress(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allow re-selecting the same file
    if (!file) return;

    await this.run(async () => {
      const result = await this.backup.importBackup(await file.text());
      if (!result.ok) {
        this.message.set({ kind: 'error', text: result.error });
        return;
      }
      this.message.set({ kind: 'success', text: 'Backup restored.' });
      if (!this.store.hasProfile()) await this.router.navigateByUrl('/onboarding');
    });
  }

  protected async confirmReset(): Promise<void> {
    await this.run(async () => {
      await this.store.resetAll();
      await this.learning.load();
      await this.router.navigateByUrl('/onboarding');
    });
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.message.set(null);
    try {
      await task();
    } catch (error) {
      console.error('[ProfilePage] Action failed', error);
      this.message.set({ kind: 'error', text: 'Something went wrong. Your data was not changed.' });
    } finally {
      this.busy.set(false);
      this.confirmingReset.set(false);
    }
  }
}
