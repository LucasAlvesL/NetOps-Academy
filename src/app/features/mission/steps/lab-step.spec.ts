import { ComponentFixture, TestBed } from '@angular/core/testing';
import { W0_MISSIONS } from '../../../content/w0/w0-missions';
import { LabStep } from '../../../learning/mission.model';
import { LabStepView } from './lab-step';
import { StepResult } from './step-result';

// Labs live in a mission's steps or, once moved to the Labs section, in its challenge.
const lab = W0_MISSIONS.flatMap((m) => [...m.steps, ...(m.challenges ?? [])]).find(
  (s): s is LabStep => s.kind === 'lab',
);

describe('LabStepView', () => {
  let fixture: ComponentFixture<LabStepView>;
  let el: HTMLElement;
  let result: StepResult | undefined;

  beforeEach(async () => {
    if (!lab) throw new Error('World 0 needs a lab');
    fixture = TestBed.createComponent(LabStepView);
    fixture.componentRef.setInput('step', lab);
    fixture.componentInstance.done.subscribe((r) => (result = r));
    el = fixture.nativeElement as HTMLElement;
    result = undefined;
    await fixture.whenStable();
  });

  function button(label: string): HTMLButtonElement {
    const found = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(label));
    if (!found) throw new Error(`button "${label}" not found`);
    return found;
  }

  async function type(command: string): Promise<void> {
    const input = el.querySelector<HTMLInputElement>('#lab-command');
    if (!input) throw new Error('command input not found');
    input.value = command;
    input.dispatchEvent(new Event('input'));
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  function screenText(): string {
    return el.querySelector('div.screen')?.textContent ?? '';
  }

  function keydown(key: string): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    el.querySelector('#lab-command')?.dispatchEvent(event);
    return event;
  }

  async function typeOnly(text: string): Promise<HTMLInputElement> {
    const input = el.querySelector<HTMLInputElement>('#lab-command');
    if (!input) throw new Error('command input not found');
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    return input;
  }

  it('suggests and completes commands with Tab, and lets Tab leave an empty prompt', async () => {
    expect(keydown('Tab').defaultPrevented).toBe(false);

    let input = await typeOnly('pi');
    expect(el.querySelector('.ghost')?.textContent).toContain('ng');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('[role="listbox"]')?.textContent).toContain('ping <ip>');

    expect(keydown('Tab').defaultPrevented).toBe(true);
    await fixture.whenStable();
    input = el.querySelector<HTMLInputElement>('#lab-command') ?? input;
    expect(input.value).toBe('ping ');
    expect(el.querySelector('[role="listbox"]')?.textContent).toContain('<ip>');

    keydown('Escape');
    await fixture.whenStable();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('picks a suggestion with the arrow keys and Enter', async () => {
    const input = await typeOnly('ip ');
    keydown('ArrowDown');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toMatch(/-0$/);
    expect(keydown('Enter').defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(input.value).toBe('ip addr ');
  });

  it('runs commands on the selected device and shows the output', async () => {
    await type('ip addr');
    expect(screenText()).toContain('pc1:~$ ip addr');
    expect(screenText()).toContain('10.0.0.10/24');

    button('pc2').click();
    await fixture.whenStable();
    expect(screenText()).not.toContain('10.0.0.10/24');
  });

  it('counts a failed check run as an attempt and shows what it observed', async () => {
    button('Run checks').click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Check runs that failed: 1');
    expect(el.textContent).toContain('Observed:');
  });

  it('passes once the student fixes the network', async () => {
    button('pc2').click();
    await fixture.whenStable();
    await type('ip addr add 10.0.0.20/24 dev eth0');
    button('Run checks').click();
    await fixture.whenStable();
    expect(el.textContent).toContain('All objectives met.');
    button('Continue').click();
    expect(result).toEqual({ hintsShown: 0, wrongAttempts: 0, revealed: false });
  });

  it('draws the topology and opens a console from the diagram', async () => {
    const nodes = [...el.querySelectorAll<SVGGElement>('g.node')];
    expect(nodes.map((n) => n.getAttribute('aria-label'))).toEqual(
      expect.arrayContaining(['pc1, host, 10.0.0.10/24', 'pc2, host, no IP address']),
    );
    nodes
      .find((n) => n.getAttribute('aria-label')?.startsWith('pc2'))
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    await type('ip addr');
    expect(screenText()).toContain('pc2:~$ ip addr');
  });

  it('captures traffic and decodes a frame down to its bytes', async () => {
    await type('ping -c 1 10.0.0.20');
    expect(el.querySelectorAll('line.pulse').length).toBeGreaterThan(0);

    button('Packets').click();
    await fixture.whenStable();
    const rows = [...el.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]?.textContent).toContain('Request who-has 10.0.0.20 tell 10.0.0.10');

    el.querySelector<HTMLButtonElement>('button[aria-label="Inspect frame 1"]')?.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    expect(el.textContent).toContain('Address Resolution Protocol');
    expect(el.textContent).toContain('Broadcast (ff:ff:ff:ff:ff:ff)');
    expect(el.querySelectorAll('.byte').length).toBe(42);

    const filter = el.querySelector<HTMLInputElement>('input[type="search"]');
    if (!filter) throw new Error('filter not found');
    filter.value = 'icmp';
    filter.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(el.querySelectorAll('tbody tr').length).toBe(0);
  });

  it('resets the network to its broken starting state', async () => {
    button('pc2').click();
    await fixture.whenStable();
    await type('ip addr add 10.0.0.20/24 dev eth0');
    button('Reset lab').click();
    await fixture.whenStable();
    button('Run checks').click();
    await fixture.whenStable();
    expect(el.textContent).not.toContain('All objectives met.');
  });
});
