import { DayKey, Streak } from './progress.model';

/** Local calendar day as YYYY-MM-DD (streaks follow the student's own day, not UTC). */
export function toDayKey(date: Date): DayKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function previousDay(day: DayKey): DayKey {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return toDayKey(new Date(y, m - 1, d - 1));
}

/** Streak after the student is active on `today`. Pure: returns a new object. */
export function nextStreak(streak: Streak, today: DayKey): Streak {
  if (streak.lastActiveDay === today) {
    return streak;
  }
  const current = streak.lastActiveDay === previousDay(today) ? streak.current + 1 : 1;
  return { current, best: Math.max(streak.best, current), lastActiveDay: today };
}
