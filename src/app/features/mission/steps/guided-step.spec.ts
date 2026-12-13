import { ComponentFixture, TestBed } from '@angular/core/testing';
import { W0_MISSIONS } from '../../../content/w0/w0-missions';
import { LabRequest, LabResponseMap } from '../../../lab/lab-protocol';
import { InlineLabSession, LAB_SESSION_FACTORY, LabSession } from '../../../lab/lab-session';
import { GuidedStep, LabStep } from '../../../learning/mission.model';
import { GuidedStepView } from './guided-step';
import { StepResult } from './step-result';

const lab = W0_MISSIONS.flatMap((m) => [...m.steps, ...(m.challenges ?? [])]).find(
  (s): s is LabStep => s.kind === 'lab',
);

describe('GuidedStepView', () => {
  let fixture: ComponentFixture<GuidedStepView>;
  let el: HTMLElement;
  let result: StepResult | undefined;

  beforeEach(async () => {
    if (!lab) throw new Error('World 0 needs a lab');
    const step: GuidedStep = {
      kind: 'guided',
      id: 'try-it',
      conceptId: lab.conceptId,
      title: 'Look at your address',
      objective: 'Find out what pc1 knows about itself.',
      scenario: lab.scenario,
      consoles: ['pc1'],
      tasks: [
        { device: 'pc1', command: 'ip addr', why: 'Addresses first.', explain: 'That is pc1.' },
        {
          device: 'pc1',
          command: 'ip neigh',
          why: 'Who has pc1 met?',
          explain: 'The ARP cache.',
          accept: ['ip n'],
        },
      ],
    };
    fixture = TestBed.createComponent(GuidedStepView);
    fixture.componentRef.setInput('step', step);
    fixture.componentInstance.done.subscribe((r) => (result = r));
    el = fixture.nativeElement as HTMLElement;
    result = undefined;
    await fixture.whenStable();
  });

  function continueButton(): HTMLButtonElement | undefined {
    return [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Continue'),
    );
  }

  async function submit(command: string): Promise<void> {
    const input = el.querySelector<HTMLInputElement>('#guided-command');
    if (!input) throw new Error('command input not found');
    input.value = command;
    input.dispatchEvent(new Event('input'));
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('fills the shown command, explains it once run, and finishes after every task', async () => {
    expect(el.textContent).toContain('Addresses first.');
    expect(continueButton()?.disabled).toBe(true);

    el.querySelector<HTMLButtonElement>('.command-chip')?.click();
    await fixture.whenStable();
    expect(el.querySelector<HTMLInputElement>('#guided-command')?.value).toBe('ip addr');

    await submit('ip addr');
    expect(el.textContent).toContain('That is pc1.');
    expect(el.textContent).toContain('Who has pc1 met?');

    await submit('ip route'); // Not the task: nothing advances.
    expect(continueButton()?.disabled).toBe(true);

    await submit('ip  N');
    expect(el.textContent).toContain('The ARP cache.');
    expect(continueButton()?.disabled).toBe(false);
    continueButton()?.click();
    expect(result).toEqual({ hintsShown: 0, wrongAttempts: 0, revealed: false });
  });
});

/** Answers like the real Web Worker: in a later task, not in the same microtask flush. */
class DeferredLabSession implements LabSession {
  private readonly inline = new InlineLabSession();

  async request<T extends LabRequest>(request: T): Promise<LabResponseMap[T['type']]> {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return this.inline.request(request);
  }

  dispose(): void {
    this.inline.dispose();
  }
}

describe('GuidedStepView with a worker-like session', () => {
  it('prints the output and completes the task once the simulation answers', async () => {
    if (!lab) throw new Error('World 0 needs a lab');
    TestBed.configureTestingModule({
      providers: [{ provide: LAB_SESSION_FACTORY, useValue: () => new DeferredLabSession() }],
    });
    const fixture = TestBed.createComponent(GuidedStepView);
    fixture.componentRef.setInput('step', {
      kind: 'guided',
      id: 'try-it',
      conceptId: lab.conceptId,
      title: 'Look at your address',
      objective: 'Find out what pc1 knows about itself.',
      scenario: lab.scenario,
      consoles: ['pc1'],
      tasks: [{ device: 'pc1', command: 'ip addr', why: 'Addresses first.', explain: 'Done.' }],
    } satisfies GuidedStep);
    const el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();

    const input = el.querySelector<HTMLInputElement>('#guided-command');
    if (!input) throw new Error('command input not found');
    input.value = 'ip addr';
    input.dispatchEvent(new Event('input'));
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(el.textContent).toContain('inet ');
    expect(el.querySelectorAll('.task.done').length).toBe(1);
  });
});
