import { canReveal, earnedXp, nextHintCost, totalHintCost } from './scoring';

describe('scoring', () => {
  it('charges escalating hint costs', () => {
    expect(totalHintCost(0)).toBe(0);
    expect(totalHintCost(2)).toBe(15);
    expect(totalHintCost(3)).toBe(35);
    expect(nextHintCost(0)).toBe(5);
    expect(nextHintCost(3)).toBeNull();
  });

  it('pays full XP for a clean solve', () => {
    expect(earnedXp(20, { hintsShown: 0, wrongAttempts: 0, revealed: false })).toBe(20);
  });

  it('reduces XP for hints and wrong attempts, never below zero', () => {
    expect(earnedXp(20, { hintsShown: 1, wrongAttempts: 1, revealed: false })).toBe(12);
    expect(earnedXp(20, { hintsShown: 3, wrongAttempts: 5, revealed: false })).toBe(0);
  });

  it('allows a reveal only after every hint and two wrong attempts', () => {
    expect(canReveal({ hintsShown: 3, wrongAttempts: 1, revealed: false })).toBe(false);
    expect(canReveal({ hintsShown: 2, wrongAttempts: 9, revealed: false })).toBe(false);
    expect(canReveal({ hintsShown: 3, wrongAttempts: 2, revealed: false })).toBe(true);
  });

  it('pays nothing for a revealed solution', () => {
    expect(earnedXp(50, { hintsShown: 3, wrongAttempts: 3, revealed: true })).toBe(0);
  });
});
