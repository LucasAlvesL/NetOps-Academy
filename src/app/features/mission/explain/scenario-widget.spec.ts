import { TestBed } from '@angular/core/testing';
import { recordScenario } from '@netops/sim-engine/replay/recorder';
import { ScenarioWidget } from '../../../learning/mission.model';
import { SCENARIO_RECORDER, buildMoments, tablesAt } from './scenario-player';
import { ScenarioWidgetView } from './scenario-widget';

const WIDGET: ScenarioWidget = {
  kind: 'scenario',
  title: 'First ping',
  scenario: {
    seed: 7,
    devices: [
      { kind: 'switch', id: 'sw1' },
      { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
      { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
    ],
    links: [
      { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
      { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
    ],
  },
  beats: [
    { device: 'pc1', command: 'ping -c 1 10.0.0.20', caption: 'pc1 must find pc2 first.' },
    { device: 'pc1', command: 'arp -n', caption: 'The cache now holds pc2.' },
  ],
  watch: [{ device: 'sw1', table: 'mac' }],
};

describe('scenario playback model', () => {
  const rec = recordScenario(WIDGET.scenario, WIDGET.beats, WIDGET.watch);

  it('makes one moment per frame, and one for a beat with no frames', () => {
    const moments = buildMoments(rec);
    const pingFrames = rec.beats[0]?.frames.length ?? 0;
    expect(moments.length).toBe(pingFrames + 1);
    expect(moments.at(-1)?.frame).toBeNull();
  });

  it('marks table rows that are new since the previous moment', () => {
    const moments = buildMoments(rec);
    expect(tablesAt(rec, moments, -1)[0]?.rows).toEqual([]);
    const first = tablesAt(rec, moments, 0)[0];
    expect(first?.rows.length).toBe(1);
    expect(first?.fresh).toEqual([true]);
    expect(tablesAt(rec, moments, 1)[0]?.fresh[0]).toBe(false);
  });
});

describe('ScenarioWidgetView', () => {
  async function setup() {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SCENARIO_RECORDER,
          useValue: async (...args: Parameters<typeof recordScenario>) => recordScenario(...args),
        },
      ],
    });
    const fixture = TestBed.createComponent(ScenarioWidgetView);
    fixture.componentRef.setInput('widget', WIDGET);
    let ready = 0;
    fixture.componentInstance.ready.subscribe(() => ready++);
    fixture.detectChanges();
    // Let the (async) recorder resolve, then render.
    for (let i = 0; i < 5; i++) await Promise.resolve();
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      el.querySelector<HTMLButtonElement>(`.controls button[aria-label="${label}"]`);
    return { fixture, el, button, ready: () => ready };
  }

  it('steps frame by frame with captions, and is ready at the last frame', async () => {
    const { fixture, el, button, ready } = await setup();
    expect(el.textContent).toContain('Press play');
    expect(button('Previous frame')?.disabled).toBe(true);

    button('Next frame')?.click();
    await fixture.whenStable();
    expect(el.querySelector('.beat-caption')?.textContent).toContain('pc1 must find pc2 first.');
    expect(el.querySelector('.frame')?.textContent).toContain('pc1 → sw1');
    expect(el.querySelector('.frame')?.textContent).toContain('broadcast');
    expect(el.querySelector('.packets .packet')).not.toBeNull();
    expect(el.querySelector('tr.fresh')).not.toBeNull();
    expect(el.querySelector('.terminal')?.textContent).toContain('ping -c 1 10.0.0.20');

    while (!button('Next frame')?.disabled) {
      button('Next frame')?.click();
      await fixture.whenStable();
    }
    expect(el.textContent).toContain('No frames');
    expect(ready()).toBe(1);

    button('Restart')?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Press play');
  });

  it('plays on its own and stops at the end', async () => {
    vi.useFakeTimers();
    try {
      const { fixture, el, ready } = await setup();
      el.querySelector<HTMLButtonElement>('.play')?.click();
      await vi.runAllTimersAsync();
      fixture.detectChanges();
      expect(ready()).toBe(1);
      expect(el.querySelector('.play')?.textContent?.trim()).toBe('Replay');
    } finally {
      vi.useRealTimers();
    }
  });
});
