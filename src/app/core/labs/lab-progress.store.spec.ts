import { TestBed } from '@angular/core/testing';
import { ProgressStore } from '../progress/progress.store';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { LabProgressStore, labXp } from './lab-progress.store';

describe('LabProgressStore', () => {
  let ctx: TestDbContext;
  let progress: ProgressStore;
  let labs: LabProgressStore;

  beforeEach(async () => {
    ctx = provideTestDb();
    progress = TestBed.inject(ProgressStore);
    labs = TestBed.inject(LabProgressStore);
    await progress.load();
    await progress.createProfile('ghost');
    await labs.load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  const run = { hintsUsed: 0, revealed: false, elapsedMs: 60_000 };
  const catalog = { awardXp: { difficulty: 'medium' as const } };

  it('scales XP by hints and pays nothing for a revealed solution', () => {
    expect(labXp('hard', 0, false)).toBe(200);
    expect(labXp('hard', 2, false)).toBe(100);
    expect(labXp('easy', 9, false)).toBe(13);
    expect(labXp('easy', 0, true)).toBe(0);
  });

  it('tracks attempts, then awards catalog XP once on the first solve', async () => {
    expect(labs.status('w5.lab-dhcp')).toBe('new');
    expect(await labs.recordRun('w5.lab-dhcp', { ...run, passed: false, ...catalog })).toBe(0);
    expect(labs.status('w5.lab-dhcp')).toBe('attempted');

    expect(await labs.recordRun('w5.lab-dhcp', { ...run, passed: true, ...catalog })).toBe(100);
    expect(await labs.recordRun('w5.lab-dhcp', { ...run, passed: true, ...catalog })).toBe(0);
    expect(progress.profile()?.xp).toBe(100);

    const record = labs.records().get('w5.lab-dhcp');
    expect(record).toMatchObject({ attempts: 3, bestTimeMs: 60_000 });
    expect(record?.solvedAt).not.toBeNull();
    expect(labs.solvedCount()).toBe(1);
  });

  it('keeps the best time and never pays XP for campaign solves', async () => {
    await labs.recordRun('w1.lab-x', { ...run, passed: true, elapsedMs: null, awardXp: null });
    await labs.recordRun('w1.lab-x', { ...run, passed: true, elapsedMs: 30_000, ...catalog });
    expect(progress.profile()?.xp).toBe(0);
    expect(labs.records().get('w1.lab-x')?.bestTimeMs).toBe(30_000);
  });

  it('persists across reloads', async () => {
    await labs.recordRun('w2.lab-y', { ...run, passed: false, awardXp: null });
    const fresh = TestBed.runInInjectionContext(() => new LabProgressStore());
    await fresh.load();
    expect(fresh.status('w2.lab-y')).toBe('attempted');
  });
});
