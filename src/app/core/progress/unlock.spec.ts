import { WorldId } from '../../content/worlds';
import { isWorldUnlocked } from './unlock';

describe('isWorldUnlocked', () => {
  const none = new Map<WorldId, number>();

  it('always unlocks the bootcamp', () => {
    expect(isWorldUnlocked(0, none)).toBe(true);
  });

  it('locks a world until the previous one is mastered', () => {
    expect(isWorldUnlocked(1, none)).toBe(false);
    expect(isWorldUnlocked(1, new Map<WorldId, number>([['w0', 0.79]]))).toBe(false);
    expect(isWorldUnlocked(1, new Map<WorldId, number>([['w0', 0.8]]))).toBe(true);
  });

  it('does not skip worlds', () => {
    const mastery = new Map<WorldId, number>([['w0', 1]]);
    expect(isWorldUnlocked(2, mastery)).toBe(false);
  });

  it('rejects out-of-range indexes', () => {
    expect(isWorldUnlocked(42, new Map<WorldId, number>([['w9', 1]]))).toBe(false);
  });
});
