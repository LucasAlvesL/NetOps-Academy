import { DAY_MS, INITIAL_EASE, isDue, nextDueAt, scheduleReview } from './srs';

const now = new Date('2026-03-10T12:00:00.000Z');
const daysLater = (iso: string): number => (Date.parse(iso) - now.getTime()) / DAY_MS;

describe('scheduleReview (SM-2)', () => {
  it('schedules a newly learned concept for tomorrow', () => {
    const card = scheduleReview(undefined, 'c-binary', 5, now);
    expect(card).toMatchObject({ id: 'c-binary', conceptId: 'c-binary', reps: 1, intervalDays: 1 });
    expect(card.ease).toBeCloseTo(INITIAL_EASE + 0.1);
    expect(daysLater(card.dueAt)).toBe(1);
  });

  it('spaces successful reviews further and further apart', () => {
    let card = scheduleReview(undefined, 'c', 4, now);
    card = scheduleReview(card, 'c', 4, now);
    expect(card.intervalDays).toBe(6);
    card = scheduleReview(card, 'c', 4, now);
    expect(card.intervalDays).toBe(15); // 6 × 2.5
    card = scheduleReview(card, 'c', 4, now);
    expect(card.intervalDays).toBeGreaterThan(30);
  });

  it('brings a lapsed concept back within minutes and lowers its ease', () => {
    const learned = scheduleReview(scheduleReview(undefined, 'c', 5, now), 'c', 5, now);
    const lapsed = scheduleReview(learned, 'c', 2, now);
    expect(lapsed.reps).toBe(0);
    expect(daysLater(lapsed.dueAt) * 24 * 60).toBeCloseTo(10);
    expect(lapsed.ease).toBeLessThan(learned.ease);
  });

  it('keeps ease within 1.3 and 5', () => {
    let card = scheduleReview(undefined, 'c', 0, now);
    for (let i = 0; i < 20; i++) card = scheduleReview(card, 'c', 0, now);
    expect(card.ease).toBe(1.3);
  });

  it('knows which cards are due and when the next one is', () => {
    const tomorrow = scheduleReview(undefined, 'a', 5, now);
    const soon = scheduleReview(undefined, 'b', 1, now);
    expect(isDue(tomorrow, now)).toBe(false);
    expect(isDue(tomorrow, new Date(now.getTime() + DAY_MS))).toBe(true);
    expect(nextDueAt([tomorrow, soon])).toBe(soon.dueAt);
    expect(nextDueAt([])).toBeNull();
  });
});
