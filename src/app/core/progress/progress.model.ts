import type * as z from 'zod/mini';
import type {
  dayKeySchema,
  labRecordSchema,
  lessonProgressSchema,
  profileSchema,
  reviewCardSchema,
  streakSchema,
  worldMasterySchema,
} from './progress.schema';

/**
 * Persisted record types, inferred from the Zod schemas in `progress.schema.ts`.
 * Type-only imports are erased at build time, keeping Zod out of the initial bundle.
 */
export type DayKey = z.infer<typeof dayKeySchema>;
export type Streak = z.infer<typeof streakSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type LessonProgress = z.infer<typeof lessonProgressSchema>;
export type WorldMastery = z.infer<typeof worldMasterySchema>;
export type ReviewCard = z.infer<typeof reviewCardSchema>;
export type LabRecord = z.infer<typeof labRecordSchema>;

export const CALLSIGN_PATTERN = /^[A-Za-z0-9_-]{2,20}$/;

export const EMPTY_STREAK: Streak = { current: 0, best: 0, lastActiveDay: null };

/** Returns a human-readable error, or null when the callsign is valid. */
export function callsignError(value: string): string | null {
  const v = value.trim();
  if (v.length < 2) return 'Callsign must be at least 2 characters.';
  if (v.length > 20) return 'Callsign must be at most 20 characters.';
  if (!CALLSIGN_PATTERN.test(v)) return 'Use only letters, numbers, "-" and "_".';
  return null;
}
