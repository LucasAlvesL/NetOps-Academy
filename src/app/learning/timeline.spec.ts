import { TimelineStep } from './mission.model';
import { checkTimeline, initialOrder, moveItem } from './timeline';

const step: TimelineStep = {
  kind: 'timeline',
  id: 'ir-1',
  conceptId: 'c',
  prompt: 'Order the events.',
  events: ['scan', 'login', 'escalate', 'exfil'].map((id) => ({ id, text: id })),
  hints: ['a', 'b', 'c'],
  explanation: '',
};

describe('timeline', () => {
  it('shuffles stably and never starts solved', () => {
    const first = initialOrder(step);
    expect(initialOrder(step)).toEqual(first);
    expect([...first].sort()).toEqual(['escalate', 'exfil', 'login', 'scan']);
    expect(checkTimeline(step, first).correct).toBe(false);
    const two: TimelineStep = { ...step, id: 'x', events: step.events.slice(0, 2) };
    expect(checkTimeline(two, initialOrder(two)).correct).toBe(false);
  });

  it('counts events in place without saying which', () => {
    expect(checkTimeline(step, ['scan', 'login', 'escalate', 'exfil'])).toEqual({
      correct: true,
      inPlace: 4,
    });
    expect(checkTimeline(step, ['scan', 'escalate', 'login', 'exfil'])).toEqual({
      correct: false,
      inPlace: 2,
    });
  });

  it('moves items and ignores out-of-range moves', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 3)).toEqual(['a', 'b', 'c']);
  });
});
