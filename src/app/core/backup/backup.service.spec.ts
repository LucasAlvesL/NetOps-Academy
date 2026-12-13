import { TestBed } from '@angular/core/testing';
import { ProgressStore } from '../progress/progress.store';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { LabProgressStore } from '../labs/lab-progress.store';
import { BackupService } from './backup.service';

describe('BackupService', () => {
  let ctx: TestDbContext;
  let store: ProgressStore;
  let backup: BackupService;

  beforeEach(async () => {
    ctx = provideTestDb();
    store = TestBed.inject(ProgressStore);
    backup = TestBed.inject(BackupService);
    await store.load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  async function seed(): Promise<void> {
    await store.createProfile('ghost');
    await store.awardXp(400);
    await store.recordWorldMastery('w0', 0.9);
  }

  it('round-trips progress through export and import', async () => {
    await seed();
    const text = JSON.stringify(await backup.createBackup());
    await store.resetAll();
    expect(store.profile()).toBeNull();

    const result = await backup.importBackup(text);

    expect(result).toEqual({ ok: true });
    expect(store.profile()?.callsign).toBe('ghost');
    expect(store.profile()?.xp).toBe(400);
    expect(store.worlds()[1]?.unlocked).toBe(true);
  });

  it('includes lab progress, and accepts older backups without it', async () => {
    await seed();
    const labs = TestBed.inject(LabProgressStore);
    await labs.recordRun('w5.lab-dhcp', {
      passed: true,
      hintsUsed: 0,
      revealed: false,
      elapsedMs: 1000,
      awardXp: null,
    });
    const full = await backup.createBackup();
    expect(full.data.labs).toHaveLength(1);

    expect(await backup.importBackup(JSON.stringify(full))).toEqual({ ok: true });
    expect(labs.status('w5.lab-dhcp')).toBe('solved');

    const { labs: _dropped, ...olderData } = full.data;
    void _dropped;
    expect(await backup.importBackup(JSON.stringify({ ...full, data: olderData }))).toEqual({
      ok: true,
    });
    expect(labs.status('w5.lab-dhcp')).toBe('new');
  });

  it('rejects text that is not JSON', async () => {
    const result = await backup.importBackup('not json {');
    expect(result).toEqual({ ok: false, error: 'That file is not valid JSON.' });
  });

  it('rejects JSON that is not a NetOps backup', async () => {
    const result = await backup.importBackup(JSON.stringify({ hello: 'world' }));
    expect(result.ok).toBe(false);
  });

  it('rejects tampered values and leaves existing progress untouched', async () => {
    await seed();
    const tampered = await backup.createBackup();
    const json = JSON.parse(JSON.stringify(tampered)) as { data: { profile: { xp: number } } };
    json.data.profile.xp = -5;

    const result = await backup.importBackup(JSON.stringify(json));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/data\.profile\.xp/);
    expect((await ctx.db.profile.get('me'))?.xp).toBe(400);
  });

  it('drops unknown fields instead of storing them', async () => {
    await seed();
    const json = JSON.parse(JSON.stringify(await backup.createBackup())) as {
      data: { profile: Record<string, unknown> };
    };
    json.data.profile['injected'] = '<script>alert(1)</script>';

    const result = await backup.importBackup(JSON.stringify(json));

    expect(result.ok).toBe(true);
    const saved = (await ctx.db.profile.get('me')) as unknown as Record<string, unknown>;
    expect(saved['injected']).toBeUndefined();
  });

  it('rejects oversized files before parsing', async () => {
    const result = await backup.importBackup(' '.repeat(5 * 1024 * 1024 + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/too large/);
  });
});
