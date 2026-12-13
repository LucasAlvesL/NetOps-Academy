import { TestBed } from '@angular/core/testing';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { NETOPS_DB } from '../storage/netops-db';
import { ProgressStore } from './progress.store';

describe('ProgressStore', () => {
  let ctx: TestDbContext;
  let store: ProgressStore;

  beforeEach(async () => {
    ctx = provideTestDb();
    store = TestBed.inject(ProgressStore);
    await store.load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  it('starts with no profile and only the bootcamp unlocked', () => {
    expect(store.profile()).toBeNull();
    expect(store.hasProfile()).toBe(false);
    const worlds = store.worlds();
    expect(worlds[0]?.unlocked).toBe(true);
    expect(worlds.slice(1).every((w) => !w.unlocked)).toBe(true);
  });

  it('creates and persists a profile with a one-day streak', async () => {
    await store.createProfile('  ghost_01 ');
    const saved = await ctx.db.profile.get('me');
    expect(saved?.callsign).toBe('ghost_01');
    expect(saved?.xp).toBe(0);
    expect(saved?.streak).toEqual({ current: 1, best: 1, lastActiveDay: '2026-03-10' });
    expect(store.rank().title).toBe('Recruit');
  });

  it('restores the profile on the next load', async () => {
    await store.createProfile('ghost');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: NETOPS_DB, useValue: ctx.db }] });
    const fresh = TestBed.inject(ProgressStore);
    await fresh.load();
    expect(fresh.profile()?.callsign).toBe('ghost');
  });

  it('rejects an invalid callsign without writing anything', async () => {
    await expect(store.createProfile('x')).rejects.toThrow(/at least 2/);
    await expect(store.createProfile('drop table;')).rejects.toThrow(/letters, numbers/);
    expect(await ctx.db.profile.count()).toBe(0);
  });

  it('awards XP, promotes rank and extends the streak on a new day', async () => {
    await store.createProfile('ghost');
    ctx.clock.now = new Date(2026, 2, 11, 9, 0, 0);
    await store.awardXp(300);
    expect(store.profile()?.xp).toBe(300);
    expect(store.rank().title).toBe('Cadet');
    expect(store.profile()?.streak.current).toBe(2);
  });

  it('rejects non-positive or fractional XP', async () => {
    await store.createProfile('ghost');
    await expect(store.awardXp(0)).rejects.toThrow(RangeError);
    await expect(store.awardXp(-10)).rejects.toThrow(RangeError);
    await expect(store.awardXp(1.5)).rejects.toThrow(RangeError);
    expect(store.profile()?.xp).toBe(0);
  });

  it('refuses XP before onboarding', async () => {
    await expect(store.awardXp(10)).rejects.toThrow(/onboarding/);
  });

  it('unlocks the next world at 80% mastery and keeps the best score', async () => {
    await store.recordWorldMastery('w0', 0.85);
    expect(store.worlds()[1]?.unlocked).toBe(true);
    expect(store.masteredCount()).toBe(1);

    await store.recordWorldMastery('w0', 0.4);
    expect(store.worlds()[0]?.mastery).toBe(0.85);
    expect(store.worlds()[1]?.unlocked).toBe(true);
    expect((await ctx.db.mastery.get('w0'))?.score).toBe(0.85);
  });

  it('rejects mastery scores outside 0..1', async () => {
    await expect(store.recordWorldMastery('w0', 1.2)).rejects.toThrow(RangeError);
    await expect(store.recordWorldMastery('w0', Number.NaN)).rejects.toThrow(RangeError);
  });

  it('resets all progress', async () => {
    await store.createProfile('ghost');
    await store.recordWorldMastery('w0', 1);
    await store.resetAll();
    expect(store.profile()).toBeNull();
    expect(store.worlds()[1]?.unlocked).toBe(false);
    expect(await ctx.db.profile.count()).toBe(0);
    expect(await ctx.db.mastery.count()).toBe(0);
  });

  it('reports a storage error instead of throwing when IndexedDB fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(ctx.db.profile, 'get').mockRejectedValueOnce(new Error('blocked'));
    await expect(store.load()).resolves.toBeUndefined();
    expect(store.storageError()).toMatch(/cannot be saved/);
    errorSpy.mockRestore();
  });
});
