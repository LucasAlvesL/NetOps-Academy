import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuestionStep } from '../../../learning/mission.model';
import { QuestionStepView } from './question-step';
import { StepResult } from './step-result';

const step: QuestionStep = {
  kind: 'question',
  id: 'q',
  conceptId: 'c',
  prompt: 'Convert 0xC0 to decimal.',
  answer: {
    type: 'number',
    value: 192,
    misconceptions: [{ match: ['120'], feedback: 'The left digit is worth sixteens.' }],
  },
  hints: ['nudge', 'concept', 'partial'],
  explanation: 'C = 12 and 12 × 16 = 192.',
};

describe('QuestionStepView', () => {
  let fixture: ComponentFixture<QuestionStepView>;
  let el: HTMLElement;
  let result: StepResult | undefined;

  async function setup(mode: 'practice' | 'quiz' = 'practice'): Promise<void> {
    fixture = TestBed.createComponent(QuestionStepView);
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentInstance.done.subscribe((r) => (result = r));
    el = fixture.nativeElement as HTMLElement;
    result = undefined;
    await fixture.whenStable();
  }

  function button(label: string): HTMLButtonElement {
    const found = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(label));
    if (!found) throw new Error(`button "${label}" not found`);
    return found;
  }

  async function click(label: string): Promise<void> {
    button(label).click();
    await fixture.whenStable();
  }

  async function answer(text: string): Promise<void> {
    const input = el.querySelector<HTMLInputElement>('input.answer-field');
    if (!input) throw new Error('answer field not found');
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await click('Check answer');
  }

  it('reports a clean first-try solve', async () => {
    await setup();
    await answer('192');
    expect(el.textContent).toContain('C = 12 and 12 × 16 = 192.');
    await click('Continue');
    expect(result).toEqual({ hintsShown: 0, wrongAttempts: 0, revealed: false, firstTry: true });
  });

  it('gives targeted feedback without revealing the answer', async () => {
    await setup();
    await answer('120');
    expect(el.textContent).toContain('The left digit is worth sixteens.');
    expect(el.textContent).not.toContain('192');
  });

  it('charges for hints and keeps the solution locked until real effort', async () => {
    await setup();
    await click('Need a hint?');
    expect(el.textContent).toContain('nudge');
    expect(button('Show the solution').disabled).toBe(true);

    await click('Another hint');
    await click('Another hint');
    await answer('1');
    expect(button('Show the solution').disabled).toBe(true);
    await answer('2');
    expect(button('Show the solution').disabled).toBe(false);

    await click('Show the solution');
    expect(el.textContent).toContain('The answer: 192');
    await click('Continue');
    expect(result).toEqual({ hintsShown: 3, wrongAttempts: 2, revealed: true, firstTry: false });
  });

  it('allows one attempt and no hints in quiz mode', async () => {
    await setup('quiz');
    expect(el.textContent).not.toContain('Need a hint?');
    await answer('100');
    expect(el.textContent).toContain('The answer: 192');
    expect(el.querySelector<HTMLInputElement>('input.answer-field')?.disabled).toBe(true);
    await click('Continue');
    expect(result?.firstTry).toBe(false);
  });
});
