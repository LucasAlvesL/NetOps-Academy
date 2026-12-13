import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LABS } from '../../content/catalog';
import { WORLDS } from '../../content/worlds';
import { LabProgressStore, LabStatus } from '../../core/labs/lab-progress.store';
import { LabDifficulty } from '../../learning/mission.model';

type DifficultyFilter = LabDifficulty | 'all';
type StatusFilter = LabStatus | 'all';

export const DIFFICULTIES: readonly LabDifficulty[] = ['easy', 'medium', 'hard'];

/** Problem-set view of every lab, like LeetCode's list or HTB's machine list. */
@Component({
  selector: 'app-labs-catalog',
  imports: [RouterLink],
  templateUrl: './labs-catalog.html',
  styleUrl: './labs-catalog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabsCatalog implements OnInit {
  private readonly progress = inject(LabProgressStore);

  protected readonly query = signal('');
  protected readonly difficulty = signal<DifficultyFilter>('all');
  protected readonly status = signal<StatusFilter>('all');
  protected readonly tag = signal<string | null>(null);
  protected readonly worldId = signal<string>('all');

  protected readonly difficulties = DIFFICULTIES;
  protected readonly worlds = WORLDS.filter((w) => LABS.some((e) => e.mission.worldId === w.id));
  protected readonly tags = [...new Set(LABS.flatMap((e) => e.lab.tags))].sort();

  private readonly statuses = computed(() => {
    this.progress.records();
    return new Map(LABS.map((e) => [e.key, this.progress.status(e.key)]));
  });

  /** Solved / total per difficulty, for the progress header. */
  protected readonly totals = computed(() =>
    DIFFICULTIES.map((d) => {
      const labs = LABS.filter((e) => e.lab.difficulty === d);
      const solved = labs.filter((e) => this.statuses().get(e.key) === 'solved').length;
      return { difficulty: d, solved, total: labs.length };
    }),
  );
  protected readonly solved = computed(() => this.totals().reduce((s, t) => s + t.solved, 0));
  protected readonly total = LABS.length;

  protected readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    const statuses = this.statuses();
    return LABS.filter((e) => {
      if (this.difficulty() !== 'all' && e.lab.difficulty !== this.difficulty()) return false;
      if (this.status() !== 'all' && statuses.get(e.key) !== this.status()) return false;
      if (this.worldId() !== 'all' && e.mission.worldId !== this.worldId()) return false;
      const tag = this.tag();
      if (tag && !e.lab.tags.includes(tag)) return false;
      if (!q) return true;
      return (
        e.lab.title.toLowerCase().includes(q) ||
        e.lab.story.toLowerCase().includes(q) ||
        e.lab.tags.some((t) => t.includes(q))
      );
    }).map((e) => ({
      entry: e,
      status: statuses.get(e.key) ?? 'new',
      world: WORLDS.find((w) => w.id === e.mission.worldId),
    }));
  });

  ngOnInit(): void {
    this.progress.load().catch((error: unknown) => {
      console.error('[LabsCatalog] Could not load lab progress', error);
    });
  }

  protected toggleTag(tag: string): void {
    this.tag.update((current) => (current === tag ? null : tag));
  }

  protected clearFilters(): void {
    this.query.set('');
    this.difficulty.set('all');
    this.status.set('all');
    this.tag.set(null);
    this.worldId.set('all');
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected onSelect(event: Event, target: 'difficulty' | 'status' | 'world'): void {
    const value = (event.target as HTMLSelectElement).value;
    if (target === 'difficulty') this.difficulty.set(value as DifficultyFilter);
    else if (target === 'status') this.status.set(value as StatusFilter);
    else this.worldId.set(value);
  }
}
