import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { callsignError } from '../../core/progress/progress.model';
import { ProgressStore } from '../../core/progress/progress.store';
import { StoragePersistence } from '../../core/storage/storage-persistence';

interface Rule {
  readonly title: string;
  readonly text: string;
}

@Component({
  selector: 'app-onboarding',
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Onboarding {
  private readonly store = inject(ProgressStore);
  private readonly persistence = inject(StoragePersistence);
  private readonly router = inject(Router);

  protected readonly callsign = signal('');
  protected readonly touched = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly validationError = computed(() => callsignError(this.callsign()));
  protected readonly showValidationError = computed(
    () => this.touched() && this.validationError() !== null,
  );

  /** How the academy teaches: the student sees the rules before the first mission. */
  protected readonly rules: readonly Rule[] = [
    {
      title: 'Predict first',
      text: 'You commit to an answer before you see the theory. Being wrong first makes the lesson stick.',
    },
    {
      title: 'Hints cost XP',
      text: 'Three tiers: a nudge, a concept card, then one partial step. Nobody hands you the full answer.',
    },
    {
      title: 'Mastery unlocks worlds',
      text: 'You need 80% on mixed review questions, not just finished lessons, to move on.',
    },
    {
      title: 'Explain it back',
      text: 'Every mission ends with you explaining what happened, in your own words.',
    },
    {
      title: 'Spaced review',
      text: 'Concepts you miss come back for review, mixed in with other topics, just before you would forget them.',
    },
    {
      title: 'Defend by understanding',
      text: 'Every attack in the course is traced back to a networking mistake, then fixed and verified.',
    },
  ];

  protected onInput(event: Event): void {
    this.callsign.set((event.target as HTMLInputElement).value);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.touched.set(true);
    if (this.validationError() !== null || this.submitting()) return;

    this.submitting.set(true);
    this.submitError.set(null);
    try {
      await this.store.createProfile(this.callsign());
      // Best effort: protect local-only progress from eviction. Never block onboarding on it.
      await this.persistence.request().catch(() => undefined);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.submitError.set(
        error instanceof Error ? error.message : 'Could not create your profile. Try again.',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
