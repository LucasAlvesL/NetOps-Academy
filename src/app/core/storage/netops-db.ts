import { InjectionToken } from '@angular/core';
import Dexie, { DexieOptions, EntityTable } from 'dexie';
import {
  LabRecord,
  LessonProgress,
  Profile,
  ReviewCard,
  WorldMastery,
} from '../progress/progress.model';

/**
 * Local-only IndexedDB database. Nothing leaves the student's browser.
 * Schema changes must add a new `version(n)` with an upgrade — never edit an old version.
 */
export class NetopsDb extends Dexie {
  // `declare` (not `!`) so class-field semantics don't overwrite the tables Dexie assigns.
  declare profile: EntityTable<Profile, 'id'>;
  declare lessons: EntityTable<LessonProgress, 'lessonId'>;
  declare mastery: EntityTable<WorldMastery, 'worldId'>;
  declare reviewCards: EntityTable<ReviewCard, 'id'>;
  declare labs: EntityTable<LabRecord, 'labId'>;

  /** `options` lets tests inject an in-memory IndexedDB implementation. */
  constructor(name = 'netops-academy', options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({
      profile: 'id',
      lessons: 'lessonId, worldId',
      mastery: 'worldId',
      reviewCards: 'id, dueAt, conceptId',
    });
    // v2: labs catalog progress. A new table only, so no data upgrade is needed.
    this.version(2).stores({ labs: 'labId' });
  }
}

export const NETOPS_DB = new InjectionToken<NetopsDb>('NETOPS_DB', {
  providedIn: 'root',
  factory: () => new NetopsDb(),
});

/** Injectable clock so time-dependent logic (streaks) is testable. */
export const CLOCK = new InjectionToken<() => Date>('CLOCK', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
