import { RANKS, rankForXp } from './ranks';

describe('rankForXp', () => {
  it('starts every student as a Recruit', () => {
    const info = rankForXp(0);
    expect(info.title).toBe('Recruit');
    expect(info.next?.title).toBe('Cadet');
    expect(info.progress).toBe(0);
  });

  it('promotes exactly at a threshold', () => {
    expect(rankForXp(249).title).toBe('Recruit');
    expect(rankForXp(250).title).toBe('Cadet');
  });

  it('reports progress toward the next rank', () => {
    // Cadet 250 -> Technician 750: 500 XP is halfway.
    expect(rankForXp(500).progress).toBeCloseTo(0.5);
  });

  it('caps at the top rank', () => {
    const top = RANKS[RANKS.length - 1];
    const info = rankForXp(1_000_000);
    expect(info.title).toBe(top?.title);
    expect(info.next).toBeNull();
    expect(info.progress).toBe(1);
  });

  it('treats negative or invalid XP as zero', () => {
    expect(rankForXp(-50).title).toBe('Recruit');
    expect(rankForXp(Number.NaN).title).toBe('Recruit');
  });

  it('keeps rank thresholds strictly increasing', () => {
    for (let i = 1; i < RANKS.length; i++) {
      expect(RANKS[i]!.minXp).toBeGreaterThan(RANKS[i - 1]!.minXp);
    }
  });
});
