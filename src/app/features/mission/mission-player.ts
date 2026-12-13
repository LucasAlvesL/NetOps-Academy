import { PercentPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CONCEPTS_BY_ID,
  findMission,
  isMissionUnlocked,
  labKey,
  missionsForWorld,
} from '../../content/catalog';
import { LabProgressStore } from '../../core/labs/lab-progress.store';
import { LearningStore, MissionCompletion } from '../../learning/learning.store';
import { StepOutcome, conceptOf } from '../../learning/mission-flow';
import { Mission, Step } from '../../learning/mission.model';
import { ExplainStepView } from './explain/explain-step';
import { BriefingStepView } from './steps/briefing-step';
import { GuidedStepView } from './steps/guided-step';
import { DebriefStepView } from './steps/debrief-step';
import { LabStepView } from './steps/lab-step';
import { PredictStepView } from './steps/predict-step';
import { QuestionStepView } from './steps/question-step';
import { StepResult } from './steps/step-result';
import { TimelineStepView } from './steps/timeline-step';
import { WorkedExampleStepView } from './steps/worked-example-step';

/**
 * Plays one mission, step by step. Progress inside a mission lives in memory; the finished run is
 * saved in one write, so an abandoned mission never leaves half-recorded results.
 */
@Component({
  selector: 'app-mission-player',
  imports: [
    RouterLink,
    PercentPipe,
    BriefingStepView,
    ExplainStepView,
    GuidedStepView,
    PredictStepView,
    WorkedExampleStepView,
    QuestionStepView,
    TimelineStepView,
    LabStepView,
    DebriefStepView,
  ],
  templateUrl: './mission-player.html',
  styleUrl: './mission-player.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MissionPlayer {
  private readonly learning = inject(LearningStore);
  private readonly labs = inject(LabProgressStore);
  private readonly injector = inject(Injector);
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');

  /** Bound from route parameters. */
  readonly worldId = input.required<string>();
  readonly missionId = input.required<string>();

  protected readonly mission = computed(() => {
    const mission = findMission(this.missionId());
    return mission?.worldId === this.worldId() ? mission : undefined;
  });
  protected readonly unlocked = computed(() => {
    const mission = this.mission();
    return mission !== undefined && isMissionUnlocked(mission, this.learning.completedMissionIds());
  });

  // The router reuses this component when only the mission id changes (e.g. "Next mission"),
  // so the run state is linked to the mission and starts fresh whenever it changes.
  protected readonly index = linkedSignal({ source: this.mission, computation: () => 0 });
  private readonly outcomes = linkedSignal<Mission | undefined, readonly StepOutcome[]>({
    source: this.mission,
    computation: () => [],
  });
  protected readonly completion = linkedSignal<Mission | undefined, MissionCompletion | null>({
    source: this.mission,
    computation: () => null,
  });
  protected readonly saving = signal(false);
  protected readonly saveError = linkedSignal({ source: this.mission, computation: () => false });

  protected readonly steps = computed(() => this.mission()?.steps ?? []);
  /** A one-element list, so `@for ... track step.id` recreates the step component on every step. */
  protected readonly current = computed<Step[]>(() => {
    if (this.completion() || this.outcomes().length >= this.steps().length) return [];
    const step = this.steps()[this.index()];
    return step ? [step] : [];
  });
  protected readonly progress = computed(() =>
    this.completion() ? 1 : this.index() / Math.max(this.steps().length, 1),
  );

  protected readonly reviewedConcepts = computed(() =>
    [...(this.completion()?.concepts.keys() ?? [])].map(
      (id) => CONCEPTS_BY_ID.get(id)?.title ?? id,
    ),
  );
  /** The mission's unguided labs, practised in the Labs section once the lesson is done. */
  protected readonly challenges = computed(() => {
    const mission = this.mission();
    return mission
      ? (mission.challenges ?? []).map((lab) => ({ lab, key: labKey(mission, lab) }))
      : [];
  });

  protected readonly nextMission = computed(() => {
    const mission = this.mission();
    if (!mission) return undefined;
    const list = missionsForWorld(mission.worldId);
    return list[list.indexOf(mission) + 1];
  });
  protected readonly worldComplete = computed(() => {
    const mission = this.mission();
    const done = this.learning.completedMissionIds();
    return mission !== undefined && missionsForWorld(mission.worldId).every((m) => done.has(m.id));
  });

  /** Campaign lab runs count in the labs catalog too (no catalog XP: the mission pays XP). */
  protected onLabGraded(
    step: Step,
    run: { passed: boolean; hintsUsed: number; revealed: boolean },
  ): void {
    const mission = this.mission();
    if (!mission || step.kind !== 'lab') return;
    this.labs
      .recordRun(labKey(mission, step), { ...run, elapsedMs: null, awardXp: null })
      .catch((error: unknown) =>
        console.error('[MissionPlayer] Could not save lab progress', error),
      );
  }

  protected onStepDone(step: Step, result: StepResult): void {
    const outcome: StepOutcome = {
      hintsShown: result.hintsShown,
      wrongAttempts: result.wrongAttempts,
      revealed: result.revealed,
      predictedCorrectly: result.predictedCorrectly,
      rubricScore: result.rubricScore,
      stepId: step.id,
      kind: step.kind,
      conceptId: conceptOf(step),
    };
    this.outcomes.update((list) => [...list, outcome]);
    if (this.index() + 1 < this.steps().length) {
      this.index.update((i) => i + 1);
      this.focusStage();
    } else {
      void this.save();
    }
  }

  protected async save(): Promise<void> {
    const mission = this.mission();
    if (!mission || this.saving()) return;
    this.saving.set(true);
    this.saveError.set(false);
    try {
      const completion = await this.learning.completeMission(mission, this.outcomes());
      // The student may have moved on to another mission while this one was saving.
      if (this.mission() !== mission) return;
      this.completion.set(completion);
      this.focusStage();
    } catch (error) {
      console.error('[MissionPlayer] Could not save the mission result', error);
      this.saveError.set(true);
    } finally {
      this.saving.set(false);
    }
  }

  protected restart(): void {
    this.outcomes.set([]);
    this.completion.set(null);
    this.index.set(0);
    this.focusStage();
  }

  private focusStage(): void {
    afterNextRender(() => this.stage()?.nativeElement.focus(), { injector: this.injector });
  }
}
