import { Mission } from './mission.model';
import { EMPTY_EFFORT, StepOutcome, recallQuality, stepXp, summarizeMission } from './mission-flow';

const mission: Mission = {
  id: 'm',
  worldId: 'w0',
  title: 'Test',
  summary: '',
  minutes: 1,
  steps: [
    { kind: 'briefing', id: 'b', title: '', paragraphs: [] },
    {
      kind: 'predict',
      id: 'p',
      conceptId: 'c1',
      prompt: '',
      options: [],
      correct: 'x',
      reveal: '',
    },
    {
      kind: 'question',
      id: 'q',
      conceptId: 'c1',
      prompt: '',
      answer: { type: 'number', value: 1 },
      hints: ['', '', ''],
      explanation: '',
    },
    { kind: 'debrief', id: 'd', prompt: '', rubric: [], modelAnswer: '' },
  ],
};

const outcome = (o: Partial<StepOutcome> & Pick<StepOutcome, 'stepId' | 'kind'>): StepOutcome => ({
  ...EMPTY_EFFORT,
  conceptId: null,
  ...o,
});

describe('recallQuality', () => {
  it('maps effort to SM-2 quality', () => {
    expect(recallQuality(EMPTY_EFFORT)).toBe(5);
    expect(recallQuality({ ...EMPTY_EFFORT, wrongAttempts: 1 })).toBe(4);
    expect(recallQuality({ ...EMPTY_EFFORT, hintsShown: 1, wrongAttempts: 2 })).toBe(3);
    expect(recallQuality({ ...EMPTY_EFFORT, hintsShown: 2 })).toBe(2);
    expect(recallQuality({ hintsShown: 3, wrongAttempts: 2, revealed: true })).toBe(1);
  });
});

describe('stepXp', () => {
  it('pays predictions for committing, even when wrong', () => {
    expect(stepXp(outcome({ stepId: 'p', kind: 'predict', predictedCorrectly: false }))).toBe(5);
  });

  it('scales debrief XP with rubric coverage', () => {
    expect(stepXp(outcome({ stepId: 'd', kind: 'debrief', rubricScore: 0 }))).toBe(6);
    expect(stepXp(outcome({ stepId: 'd', kind: 'debrief', rubricScore: 1 }))).toBe(15);
  });
});

describe('summarizeMission', () => {
  const clean: StepOutcome[] = [
    outcome({ stepId: 'b', kind: 'briefing' }),
    outcome({ stepId: 'p', kind: 'predict', conceptId: 'c1', predictedCorrectly: false }),
    outcome({ stepId: 'q', kind: 'question', conceptId: 'c1' }),
    outcome({ stepId: 'd', kind: 'debrief', rubricScore: 1 }),
  ];

  it('scores a clean run as 100% and rates concepts as well recalled', () => {
    const result = summarizeMission(mission, clean, false);
    expect(result.score).toBe(1);
    expect(result.xpEarned).toBe(40);
    expect(result.concepts.get('c1')).toBe(5);
  });

  it('lets the weakest showing decide the concept rating, ignoring predictions', () => {
    const struggled = clean.map((o) =>
      o.stepId === 'q' ? { ...o, hintsShown: 3, wrongAttempts: 2, revealed: true } : o,
    );
    const result = summarizeMission(mission, struggled, false);
    expect(result.concepts.get('c1')).toBe(1);
    expect(result.hintsUsed).toBe(3);
    expect(result.score).toBeCloseTo(20 / 40);
  });

  it('pays a quarter of the XP on replays', () => {
    expect(summarizeMission(mission, clean, true).xpEarned).toBe(10);
  });
});
