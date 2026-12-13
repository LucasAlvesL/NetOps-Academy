import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanMatchFn,
  Route,
  RouterStateSnapshot,
  UrlTree,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { ProgressStore } from '../progress/progress.store';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { requireNoProfile, requireProfile, requireUnlockedWorld } from './route-guards';

describe('route guards', () => {
  let ctx: TestDbContext;
  let store: ProgressStore;

  beforeEach(async () => {
    ctx = provideTestDb();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    store = TestBed.inject(ProgressStore);
    await store.load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  const run = <T>(fn: () => T): T => TestBed.runInInjectionContext(fn);
  const urlOf = (result: unknown): string => (result as UrlTree).toString();
  const matchArgs: Parameters<CanMatchFn> = [{} as Route, [], {} as Parameters<CanMatchFn>[2]];

  function worldRoute(worldId: string): ActivatedRouteSnapshot {
    return { paramMap: convertToParamMap({ worldId }) } as ActivatedRouteSnapshot;
  }

  it('sends students without a profile to onboarding', () => {
    expect(urlOf(run(() => requireProfile(...matchArgs)))).toBe('/onboarding');
    expect(run(() => requireNoProfile(...matchArgs))).toBe(true);
  });

  it('lets onboarded students into the campaign and out of onboarding', async () => {
    await store.createProfile('ghost');
    expect(run(() => requireProfile(...matchArgs))).toBe(true);
    expect(urlOf(run(() => requireNoProfile(...matchArgs)))).toBe('/');
  });

  it('blocks locked and unknown worlds', async () => {
    const state = {} as RouterStateSnapshot;
    expect(run(() => requireUnlockedWorld(worldRoute('w0'), state))).toBe(true);
    expect(urlOf(run(() => requireUnlockedWorld(worldRoute('w1'), state)))).toBe('/');
    expect(urlOf(run(() => requireUnlockedWorld(worldRoute('nope'), state)))).toBe('/');

    await store.recordWorldMastery('w0', 0.8);
    expect(run(() => requireUnlockedWorld(worldRoute('w1'), state))).toBe(true);
  });
});
