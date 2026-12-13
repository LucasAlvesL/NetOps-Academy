import { Concept, LabStep, Mission } from '../learning/mission.model';
import { W0_CONCEPTS, W0_MISSIONS } from './w0/w0-missions';
import { W1_CONCEPTS, W1_MISSIONS } from './w1/w1-missions';
import { W2_CONCEPTS, W2_MISSIONS } from './w2/w2-missions';
import { W3_CONCEPTS, W3_MISSIONS } from './w3/w3-missions';
import { W4_CONCEPTS, W4_MISSIONS } from './w4/w4-missions';
import { W5_CONCEPTS, W5_MISSIONS } from './w5/w5-missions';
import { W6_CONCEPTS, W6_MISSIONS } from './w6/w6-missions';
import { W7_CONCEPTS, W7_MISSIONS } from './w7/w7-missions';
import { W8_CONCEPTS, W8_MISSIONS } from './w8/w8-missions';
import { W9_CONCEPTS, W9_MISSIONS } from './w9/w9-missions';
import { WorldId } from './worlds';

/**
 * Campaign missions teach; Labs test. Lab steps written inside a mission become its challenges
 * (solved in the Labs section), and predict-before-teaching steps are dropped: lessons start by
 * teaching, and questions come after.
 */
export function toLesson(mission: Mission): Mission {
  const labs = mission.steps.filter((step): step is LabStep => step.kind === 'lab');
  return {
    ...mission,
    steps: mission.steps.filter((step) => step.kind !== 'lab' && step.kind !== 'predict'),
    challenges: [...(mission.challenges ?? []), ...labs],
  };
}

/** All lesson content. Each world's file is registered here. */
export const MISSIONS: readonly Mission[] = [
  ...W0_MISSIONS,
  ...W1_MISSIONS,
  ...W2_MISSIONS,
  ...W3_MISSIONS,
  ...W4_MISSIONS,
  ...W5_MISSIONS,
  ...W6_MISSIONS,
  ...W7_MISSIONS,
  ...W8_MISSIONS,
  ...W9_MISSIONS,
].map(toLesson);
export const CONCEPTS: readonly Concept[] = [
  ...W0_CONCEPTS,
  ...W1_CONCEPTS,
  ...W2_CONCEPTS,
  ...W3_CONCEPTS,
  ...W4_CONCEPTS,
  ...W5_CONCEPTS,
  ...W6_CONCEPTS,
  ...W7_CONCEPTS,
  ...W8_CONCEPTS,
  ...W9_CONCEPTS,
];

export const CONCEPTS_BY_ID: ReadonlyMap<string, Concept> = new Map(CONCEPTS.map((c) => [c.id, c]));

export function missionsForWorld(worldId: WorldId): readonly Mission[] {
  return MISSIONS.filter((m) => m.worldId === worldId);
}

export function conceptsForWorld(worldId: WorldId): readonly Concept[] {
  return CONCEPTS.filter((c) => c.worldId === worldId);
}

export function findMission(id: string | null | undefined): Mission | undefined {
  return MISSIONS.find((m) => m.id === id);
}

/** A mission unlocks when the one before it in the same world is completed. */
export function isMissionUnlocked(mission: Mission, completed: ReadonlySet<string>): boolean {
  const list = missionsForWorld(mission.worldId);
  const index = list.indexOf(mission);
  if (index <= 0) return index === 0;
  const previous = list[index - 1];
  return previous !== undefined && completed.has(previous.id);
}

/** A lab in the labs catalog, with the mission (and so the world) that teaches its topic. */
export interface LabEntry {
  /** Unique across worlds (lab step ids repeat between worlds), e.g. `w6.lab-capture`. */
  readonly key: string;
  readonly lab: LabStep;
  readonly mission: Mission;
}

export function labKey(mission: Mission, lab: LabStep): string {
  return `${mission.worldId}.${lab.id}`;
}

/** Every lab, in campaign order. Labs are defined once, inside missions, and shared. */
export const LABS: readonly LabEntry[] = MISSIONS.flatMap((mission) =>
  (mission.challenges ?? []).map((lab) => ({ key: labKey(mission, lab), lab, mission })),
);

export function findLab(key: string | null | undefined): LabEntry | undefined {
  return LABS.find((entry) => entry.key === key);
}
