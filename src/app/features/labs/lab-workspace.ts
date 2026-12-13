import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LABS, findLab } from '../../content/catalog';
import { findWorld } from '../../content/worlds';
import { LabProgressStore, labXp } from '../../core/labs/lab-progress.store';
import { RichText } from '../../shared/ui/rich-text';
import { LabStepView } from '../mission/steps/lab-step';

type Tab = 'description' | 'writeup' | 'notes';

const NOTES_PREFIX = 'netops-notes:';
const MAX_NOTES = 10_000;

/** Formats milliseconds as m:ss (or h:mm:ss). */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** One lab in the catalog: problem on the left, simulator on the right (HTB/LeetCode style). */
@Component({
  selector: 'app-lab-workspace',
  imports: [RouterLink, RichText, LabStepView],
  templateUrl: './lab-workspace.html',
  styleUrl: './lab-workspace.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabWorkspace implements OnInit {
  private readonly progress = inject(LabProgressStore);

  /** Route parameter (component input binding). */
  readonly labId = input.required<string>();

  protected readonly entry = computed(() => findLab(this.labId()));
  protected readonly world = computed(() => findWorld(this.entry()?.mission.worldId));
  protected readonly record = computed(() => {
    const key = this.entry()?.key;
    return key ? this.progress.records().get(key) : undefined;
  });
  protected readonly solved = computed(() => Boolean(this.record()?.solvedAt));
  protected readonly writeupUnlocked = computed(
    () => this.solved() || this.record()?.revealed === true,
  );
  protected readonly next = computed(() => {
    const index = LABS.findIndex((e) => e.key === this.entry()?.key);
    return index >= 0 ? LABS[index + 1] : undefined;
  });
  protected readonly reward = computed(() => {
    const lab = this.entry()?.lab;
    return lab ? labXp(lab.difficulty, 0, false) : 0;
  });

  protected readonly tab = signal<Tab>('description');
  protected readonly notes = signal('');
  protected readonly earned = signal<number | null>(null);
  protected readonly now = signal(Date.now());
  private startedAt = Date.now();
  private stoppedAt: number | null = null;

  protected readonly elapsed = computed(() =>
    formatDuration((this.stoppedAt ?? this.now()) - this.startedAt),
  );
  protected readonly formatDuration = formatDuration;

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    // The route reuses this component for "Next lab": start fresh whenever the lab changes.
    effect(() => {
      this.entry();
      untracked(() => this.restart());
    });
  }

  ngOnInit(): void {
    this.progress.load().catch((error: unknown) => {
      console.error('[LabWorkspace] Could not load lab progress', error);
    });
  }

  protected onGraded(run: {
    passed: boolean;
    hintsUsed: number;
    revealed: boolean;
    elapsedMs: number;
  }): void {
    const entry = this.entry();
    if (!entry) return;
    if (run.passed && this.stoppedAt === null) this.stoppedAt = Date.now();
    this.progress
      .recordRun(entry.key, { ...run, awardXp: { difficulty: entry.lab.difficulty } })
      .then((xp) => {
        if (run.passed) {
          this.earned.set(xp);
          this.tab.set('writeup');
        }
      })
      .catch((error: unknown) => console.error('[LabWorkspace] Could not save progress', error));
  }

  private restart(): void {
    this.startedAt = Date.now();
    this.stoppedAt = null;
    this.earned.set(null);
    this.tab.set('description');
    this.notes.set(this.readNotes());
  }

  protected onNotes(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value.slice(0, MAX_NOTES);
    this.notes.set(value);
    const key = this.entry()?.key;
    if (!key) return;
    try {
      if (value) localStorage.setItem(NOTES_PREFIX + key, value);
      else localStorage.removeItem(NOTES_PREFIX + key);
    } catch {
      // Storage full or blocked: notes stay for this visit only.
    }
  }

  private readNotes(): string {
    const key = this.entry()?.key;
    if (!key) return '';
    try {
      return localStorage.getItem(NOTES_PREFIX + key) ?? '';
    } catch {
      return '';
    }
  }
}
