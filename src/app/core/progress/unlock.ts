import { MASTERY_THRESHOLD, WORLDS, WorldId } from '../../content/worlds';

/**
 * Mastery gate: world N unlocks only when world N-1 reaches the mastery threshold.
 * Finishing lessons is not enough — mixed retrieval quizzes set the mastery score.
 */
export function isWorldUnlocked(index: number, mastery: ReadonlyMap<WorldId, number>): boolean {
  if (index === 0) return true;
  const previous = WORLDS[index - 1];
  if (!previous) return false;
  return (mastery.get(previous.id) ?? 0) >= MASTERY_THRESHOLD;
}
