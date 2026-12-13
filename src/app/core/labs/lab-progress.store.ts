import { Injectable, computed, inject, signal } from '@angular/core';
import { LabDifficulty } from '../../learning/mission.model';
import { LabRecord } from '../progress/progress.model';
import { ProgressStore } from '../progress/progress.store';
import { CLOCK, NETOPS_DB } from '../storage/netops-db';

/** XP for a first solve in the labs catalog, before hint deductions. */
export const LAB_XP: Readonly<Record<LabDifficulty, number>> = {
  easy: 50,
  medium: 100,
  hard: 200,
};

/** Each hint removes a quarter of the reward; a revealed solution earns nothing. */
export function labXp(difficulty: LabDifficulty, hintsUsed: number, revealed: boolean): number {
  if (revealed) return 0;
  const factor = Math.max(0.25, 1 - 0.25 * hintsUsed);
  return Math.round(LAB_XP[difficulty] * factor);
}

export interface LabCheckRun {
  readonly passed: boolean;
  readonly hintsUsed: number;
  readonly revealed: boolean;
  /** Time spent in the workspace for this attempt, if measured. */
  readonly elapsedMs: number | null;
  /** Catalog solves earn XP; campaign solves already earn mission XP. */
  readonly awardXp: { readonly difficulty: LabDifficulty } | null;
}

export type LabStatus = 'new' | 'attempted' | 'solved';

/**
 * Progress in the labs catalog. One record per lab, shared with the campaign, so a lab solved in
 * either place shows as solved in both and earns its catalog XP only once.
 */
@Injectable({ providedIn: 'root' })
export class LabProgressStore {
  private readonly db = inject(NETOPS_DB);
  private readonly now = inject(CLOCK);
  private readonly progress = inject(ProgressStore);
  private readonly state = signal<ReadonlyMap<string, LabRecord>>(new Map());

  readonly records = this.state.asReadonly();
  readonly solvedCount = computed(
    () => [...this.state().values()].filter((r) => r.solvedAt !== null).length,
  );

  async load(): Promise<void> {
    const all = await this.db.labs.toArray();
    this.state.set(new Map(all.map((r) => [r.labId, r])));
  }

  status(labId: string): LabStatus {
    const record = this.state().get(labId);
    if (!record) return 'new';
    return record.solvedAt !== null ? 'solved' : 'attempted';
  }

  /** Records one run of the checks. Returns the XP awarded (0 unless this is a first solve). */
  async recordRun(labId: string, run: LabCheckRun): Promise<number> {
    const previous = this.state().get(labId);
    const now = this.now().toISOString();
    const firstSolve = run.passed && !previous?.solvedAt;
    const bestTimeMs =
      run.passed && run.elapsedMs !== null && !run.revealed
        ? Math.min(previous?.bestTimeMs ?? Number.POSITIVE_INFINITY, Math.round(run.elapsedMs))
        : (previous?.bestTimeMs ?? null);
    const record: LabRecord = {
      labId,
      attempts: (previous?.attempts ?? 0) + 1,
      hintsUsed: Math.max(previous?.hintsUsed ?? 0, run.hintsUsed),
      revealed: (previous?.revealed ?? false) || run.revealed,
      solvedAt: previous?.solvedAt ?? (run.passed ? now : null),
      bestTimeMs,
      updatedAt: now,
    };
    await this.db.labs.put(record);
    this.state.update((map) => new Map(map).set(labId, record));

    if (!firstSolve || !run.awardXp) return 0;
    const xp = labXp(run.awardXp.difficulty, run.hintsUsed, run.revealed);
    if (xp > 0) await this.progress.awardXp(xp);
    return xp;
  }
}
