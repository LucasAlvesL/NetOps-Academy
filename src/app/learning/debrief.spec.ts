import { scoreExplanation } from './debrief';
import { RubricItem } from './mission.model';

const rubric: RubricItem[] = [
  { idea: 'A byte is 8 bits', keywords: ['8 bits', 'eight bits'] },
  { idea: 'Each bit doubles the count', keywords: ['2^8', 'power of two', 'doubles'] },
  { idea: 'Verified with ping', keywords: ['ping'] },
];

describe('scoreExplanation', () => {
  it('finds ideas by any of their keywords, ignoring case and spacing', () => {
    const result = scoreExplanation('A byte has EIGHT   bits and every bit doubles it.', rubric);
    expect(result.covered).toEqual(['A byte is 8 bits', 'Each bit doubles the count']);
    expect(result.missed).toEqual(['Verified with ping']);
    expect(result.score).toBeCloseTo(2 / 3);
  });

  it('matches symbols literally and whole words only', () => {
    expect(scoreExplanation('that is 2^8 values', rubric).covered).toContain(
      'Each bit doubles the count',
    );
    expect(scoreExplanation('ARP mapping tables', rubric).covered).not.toContain(
      'Verified with ping',
    );
    expect(scoreExplanation('I used ping to check', rubric).covered).toContain(
      'Verified with ping',
    );
  });

  it('scores an empty rubric as complete', () => {
    expect(scoreExplanation('anything', []).score).toBe(1);
  });
});
