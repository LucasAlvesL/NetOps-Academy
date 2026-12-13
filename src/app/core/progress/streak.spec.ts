import { EMPTY_STREAK } from './progress.model';
import { nextStreak, toDayKey } from './streak';

describe('toDayKey', () => {
  it('formats the local calendar day with zero padding', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('nextStreak', () => {
  it('starts a streak on the first active day', () => {
    expect(nextStreak(EMPTY_STREAK, '2026-03-10')).toEqual({
      current: 1,
      best: 1,
      lastActiveDay: '2026-03-10',
    });
  });

  it('does not double-count the same day', () => {
    const s = nextStreak(EMPTY_STREAK, '2026-03-10');
    expect(nextStreak(s, '2026-03-10')).toBe(s);
  });

  it('extends the streak on consecutive days, across month and year ends', () => {
    let s = nextStreak(EMPTY_STREAK, '2026-12-31');
    s = nextStreak(s, '2027-01-01');
    expect(s.current).toBe(2);
    s = nextStreak(s, '2027-01-02');
    expect(s.current).toBe(3);
  });

  it('handles leap days', () => {
    const s = nextStreak(nextStreak(EMPTY_STREAK, '2028-02-29'), '2028-03-01');
    expect(s.current).toBe(2);
  });

  it('resets after a missed day but keeps the best streak', () => {
    let s = nextStreak(EMPTY_STREAK, '2026-03-10');
    s = nextStreak(s, '2026-03-11');
    s = nextStreak(s, '2026-03-13');
    expect(s).toEqual({ current: 1, best: 2, lastActiveDay: '2026-03-13' });
  });
});
