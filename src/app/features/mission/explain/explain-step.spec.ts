import { TestBed } from '@angular/core/testing';
import { ExplainStep } from '../../../learning/mission.model';
import { StepResult } from '../steps/step-result';
import { ExplainStepView } from './explain-step';

const STEP: ExplainStep = {
  kind: 'explain',
  id: 'x',
  conceptId: 'c',
  title: 'Bits',
  cards: [
    { text: 'Each bit has a place value.', widget: { kind: 'bits', target: 5 } },
    {
      text: 'Masks mark network bits.',
      widget: { kind: 'subnet', address: '10.0.0.9', prefix: 24 },
      check: {
        prompt: 'How many bits does /24 mark?',
        options: [
          { id: 'a', text: '8', feedback: 'That is one octet.' },
          { id: 'b', text: '24' },
        ],
        correct: 'b',
        why: 'The prefix counts network bits.',
      },
    },
  ],
};

describe('ExplainStepView', () => {
  function setup() {
    const fixture = TestBed.createComponent(ExplainStepView);
    fixture.componentRef.setInput('step', STEP);
    const results: StepResult[] = [];
    fixture.componentInstance.done.subscribe((r) => results.push(r));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const continueBtn = () =>
      [...el.querySelectorAll<HTMLButtonElement>('.continue-bar button')].at(-1);
    return { fixture, el, results, continueBtn };
  }

  it('unlocks Continue only after the widget goal is reached', async () => {
    const { fixture, el, continueBtn } = setup();
    expect(continueBtn()?.disabled).toBe(true);
    const bits = el.querySelectorAll<HTMLButtonElement>('.bit');
    bits[5]?.click(); // 4
    bits[7]?.click(); // 1
    await fixture.whenStable();
    expect(el.querySelector('.total')?.textContent).toContain('5');
    expect(continueBtn()?.disabled).toBe(false);
  });

  it('requires the right answer, counts wrong picks and finishes', async () => {
    const { fixture, el, results, continueBtn } = setup();
    const bits = el.querySelectorAll<HTMLButtonElement>('.bit');
    bits[5]?.click();
    bits[7]?.click();
    await fixture.whenStable();
    continueBtn()?.click();
    await fixture.whenStable();

    expect(el.querySelector('.facts')?.textContent).toContain('255.255.255.0');
    const options = el.querySelectorAll<HTMLButtonElement>('.option');
    options[0]?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('That is one octet.');
    expect(continueBtn()?.disabled).toBe(true);

    options[1]?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('The prefix counts network bits.');
    continueBtn()?.click();
    expect(results).toEqual([{ hintsShown: 0, wrongAttempts: 1, revealed: false }]);
  });
});
