export interface Rank {
  readonly title: string;
  readonly minXp: number;
}

export const RANKS: readonly Rank[] = [
  { title: 'Recruit', minXp: 0 },
  { title: 'Cadet', minXp: 250 },
  { title: 'Technician', minXp: 750 },
  { title: 'Analyst', minXp: 1_500 },
  { title: 'Operator', minXp: 3_000 },
  { title: 'Engineer', minXp: 5_000 },
  { title: 'Architect', minXp: 8_000 },
  { title: 'Threat Hunter', minXp: 12_000 },
  { title: 'Principal', minXp: 18_000 },
];

export interface RankInfo {
  readonly title: string;
  readonly index: number;
  readonly minXp: number;
  /** Next rank, or null at the top rank. */
  readonly next: Rank | null;
  /** Progress from this rank to the next, 0..1 (1 at the top rank). */
  readonly progress: number;
}

export function rankForXp(xp: number): RankInfo {
  const safeXp = Number.isFinite(xp) && xp > 0 ? xp : 0;
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (safeXp >= (RANKS[i] as Rank).minXp) index = i;
  }
  const current = RANKS[index] as Rank;
  const next = RANKS[index + 1] ?? null;
  const progress = next ? (safeXp - current.minXp) / (next.minXp - current.minXp) : 1;
  return { title: current.title, index, minXp: current.minXp, next, progress };
}
