import { TestBed } from '@angular/core/testing';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { CLOCK, NETOPS_DB, NetopsDb } from '../core/storage/netops-db';

let dbCounter = 0;

export interface TestDbContext {
  readonly db: NetopsDb;
  /** Mutable clock: set `clock.now` to move time. */
  readonly clock: { now: Date };
}

/**
 * Configures TestBed with an isolated in-memory IndexedDB and a controllable clock.
 * The fake IndexedDB is passed explicitly, so it works regardless of import order.
 */
export function provideTestDb(start = new Date(2026, 2, 10, 12, 0, 0)): TestDbContext {
  const db = new NetopsDb(`netops-test-${dbCounter++}`, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });
  const clock = { now: start };
  TestBed.configureTestingModule({
    providers: [
      { provide: NETOPS_DB, useValue: db },
      { provide: CLOCK, useValue: () => clock.now },
    ],
  });
  return { db, clock };
}
