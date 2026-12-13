import * as z from 'zod/mini';
import { WORLD_IDS } from '../../content/worlds';
import { CALLSIGN_PATTERN } from './progress.model';

/**
 * Runtime schemas for persisted records — the single source of truth for their shape.
 * `progress.model.ts` derives its types from these with type-only imports, so Zod is
 * bundled only where data is actually validated (backup import, a lazy-loaded feature).
 */
const nonNegativeInt = (): z.ZodMiniNumber<number> => z.number().check(z.int(), z.minimum(0));
const share = (): z.ZodMiniNumber<number> => z.number().check(z.minimum(0), z.maximum(1));
const shortId = (): z.ZodMiniString<string> => z.string().check(z.minLength(1), z.maxLength(100));

export const dayKeySchema = z
  .string()
  .check(z.regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD day'));
export const worldIdSchema = z.enum(WORLD_IDS);

export const streakSchema = z.object({
  current: nonNegativeInt(),
  best: nonNegativeInt(),
  lastActiveDay: z.nullable(dayKeySchema),
});

export const profileSchema = z.object({
  id: z.literal('me'),
  callsign: z.string().check(z.regex(CALLSIGN_PATTERN)),
  createdAt: z.iso.datetime(),
  xp: nonNegativeInt(),
  streak: streakSchema,
});

export const lessonProgressSchema = z.object({
  lessonId: shortId(),
  worldId: worldIdSchema,
  status: z.enum(['in-progress', 'completed']),
  bestScore: share(),
  attempts: nonNegativeInt(),
  hintsUsed: nonNegativeInt(),
  updatedAt: z.iso.datetime(),
});

export const worldMasterySchema = z.object({
  worldId: worldIdSchema,
  score: share(),
  updatedAt: z.iso.datetime(),
});

export const reviewCardSchema = z.object({
  id: shortId(),
  conceptId: shortId(),
  dueAt: z.iso.datetime(),
  intervalDays: z.number().check(z.minimum(0)),
  ease: z.number().check(z.minimum(1.3), z.maximum(5)),
  reps: nonNegativeInt(),
});

/** Labs catalog progress: one record per lab, shared by the catalog and the campaign. */
export const labRecordSchema = z.object({
  labId: shortId(),
  attempts: nonNegativeInt(),
  hintsUsed: nonNegativeInt(),
  revealed: z.boolean(),
  solvedAt: z.nullable(z.iso.datetime()),
  bestTimeMs: z.nullable(nonNegativeInt()),
  updatedAt: z.iso.datetime(),
});
