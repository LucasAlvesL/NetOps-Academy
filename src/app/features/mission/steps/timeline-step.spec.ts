import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimelineStep } from '../../../learning/mission.model';
import { initialOrder } from '../../../learning/timeline';
import { StepResult } from './step-result';
import { TimelineStepView } from './timeline-step';

const step: TimelineStep = {
  kind: 'timeline',
  id: 'ir',
  conceptId: 'c',
  prompt: 'Put the intrusion in order.',
  events: [
    { id: 'scan', text: 'Port scan from 203.0.113.9', time: '09:02' },
    { id: 'login', text: 'SSH login as admin', time: '09:10' },
    { id: 'exfil', text: 'Large upload to an unknown host', time: '09:40' },
  ],
  hints: ['nudge', 'concept', 'partial'],
  explanation: 'Recon comes first.',
};

describe('TimelineStepView', () => {
  let fixture: ComponentFixture<TimelineStepView>;
  let el: HTMLElement;
  let result: StepResult | undefined;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TimelineStepView);
    fixture.componentRef.setInput('step', step);
    fixture.componentInstance.done.subscribe((r) => (result = r));
    el = fixture.nativeElement as HTMLElement;
    result = undefined;
    await fixture.whenStable();
  });

  const texts = (): string[] =>
    [...el.querySelectorAll('.timeline-text')].map((n) => n.textContent?.trim() ?? '');

  function button(label: string): HTMLButtonElement {
    const found = [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.includes(label) || b.getAttribute('aria-label')?.includes(label),
    );
    if (!found) throw new Error(`button "${label}" not found`);
    return found;
  }

  async function click(label: string): Promise<void> {
    button(label).click();
    await fixture.whenStable();
  }

  /** Sorts the list with the keyboard buttons only. */
  async function solveWithButtons(): Promise<void> {
    for (let target = 0; target < step.events.length; target++) {
      const event = step.events[target]!;
      let pos = texts().findIndex((t) => t.includes(event.text));
      while (pos > target) {
        await click(`Move up: ${event.text}`);
        pos--;
      }
    }
  }

  it('starts shuffled, gives count-only feedback, and hides times', async () => {
    expect(texts().map((t) => step.events.find((e) => t.includes(e.text))?.id)).toEqual(
      initialOrder(step),
    );
    expect(el.textContent).not.toContain('09:02');
    await click('Check order');
    expect(el.querySelector('.feedback-error')?.textContent).toMatch(
      /^\s*\d of 3 events are in the right place/,
    );
  });

  it('can be solved with the move buttons, then shows times and reports first try', async () => {
    await solveWithButtons();
    expect(el.querySelector('[aria-live]')?.textContent).toMatch(/Moved to position \d of 3/);
    await click('Check order');
    expect(el.textContent).toContain('Correct order.');
    expect(el.textContent).toContain('09:02');
    await click('Continue');
    expect(result).toEqual({ hintsShown: 0, wrongAttempts: 0, revealed: false, firstTry: true });
  });

  it('reorders by drag and drop', async () => {
    const items = (): HTMLElement[] => [...el.querySelectorAll<HTMLElement>('.timeline-item')];
    const before = texts();
    const drag = new Event('dragstart') as DragEvent;
    items()[2]!.dispatchEvent(drag);
    const over = new Event('dragover', { cancelable: true });
    items()[0]!.dispatchEvent(over);
    items()[0]!.dispatchEvent(new Event('drop', { cancelable: true }));
    await fixture.whenStable();
    expect(over.defaultPrevented).toBe(true);
    expect(texts()).toEqual([before[2], before[0], before[1]]);
  });
});
