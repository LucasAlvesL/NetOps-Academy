import { RubricItem } from './mission.model';

export interface DebriefResult {
  readonly covered: readonly string[];
  readonly missed: readonly string[];
  /** Fraction of rubric ideas covered, 0..1. */
  readonly score: number;
}

/**
 * Checks which key ideas an explanation mentions. This is a coarse signal used for feedback and a
 * small XP bonus — never to block progress. The model answer and self-check do the real teaching.
 */
export function scoreExplanation(text: string, rubric: readonly RubricItem[]): DebriefResult {
  const normalized = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `;
  const covered: string[] = [];
  const missed: string[] = [];
  for (const item of rubric) {
    (item.keywords.some((keyword) => mentions(normalized, keyword)) ? covered : missed).push(
      item.idea,
    );
  }
  return { covered, missed, score: rubric.length === 0 ? 1 : covered.length / rubric.length };
}

function mentions(text: string, keyword: string): boolean {
  const k = keyword.toLowerCase().trim().replace(/\s+/g, ' ');
  if (k === '') return false;
  const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Whole words where the keyword starts/ends with a letter or digit ("ping" must not match "mapping").
  const start = /^\w/.test(k) ? '\\b' : '';
  const end = /\w$/.test(k) ? '\\b' : '';
  return new RegExp(`${start}${escaped}${end}`).test(text);
}
