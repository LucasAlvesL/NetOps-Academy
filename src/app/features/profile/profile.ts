import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BackupService } from '../../core/backup/backup.service';
import { ProgressStore } from '../../core/progress/progress.store';
import { StoragePersistence } from '../../core/storage/storage-persistence';
import { LearningStore } from '../../learning/learning.store';
import { XpBar } from '../../shared/ui/xp-bar';

interface StatusMessage {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

@Component({
  selector: 'app-profile',
  imports: [DatePipe, XpBar],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  protected readonly store = inject(ProgressStore);
  protected readonly persistence = inject(StoragePersistence);
  private readonly backup = inject(BackupService);
  private readonly learning = inject(LearningStore);
  private readonly router = inject(Router);

  protected readonly busy = signal(false);
  protected readonly message = signal<StatusMessage | null>(null);
  protected readonly confirmingReset = signal(false);

  constructor() {
    void this.persistence.refresh();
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
