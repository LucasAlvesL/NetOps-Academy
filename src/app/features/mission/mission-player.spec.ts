import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MissionCompletion } from '../../learning/learning.store';
import { provideTestDb } from '../../testing/test-db';
import { MissionPlayer } from './mission-player';

/** The run state the template reads; protected in the component. */
interface RunState {
  index: { (): number; set(value: number): void };
  completion: { (): MissionCompletion | null; set(value: MissionCompletion | null): void };
}

describe('MissionPlayer', () => {
  beforeEach(() => {
    provideTestDb();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('starts the next mission fresh when the router reuses the component', async () => {
    const fixture = TestBed.createComponent(MissionPlayer);
    fixture.componentRef.setInput('worldId', 'w0');
    fixture.componentRef.setInput('missionId', 'w0-m1-binary');
    await fixture.whenStable();

    // Finish the first mission: the "mission accomplished" state.
    const run = fixture.componentInstance as unknown as RunState;
    run.index.set(3);
    run.completion.set({} as MissionCompletion);

    // "Next mission" only changes the route parameter.
    fixture.componentRef.setInput('missionId', 'w0-m2-first-contact');
    await fixture.whenStable();

    expect(run.index()).toBe(0);
    expect(run.completion()).toBeNull();
  });
});
