import { Injectable, inject } from '@angular/core';
import * as z from 'zod/mini';
import {
  labRecordSchema,
  lessonProgressSchema,
  profileSchema,
  reviewCardSchema,
  worldMasterySchema,
} from '../progress/progress.schema';
import { LearningStore } from '../../learning/learning.store';
import { LabProgressStore } from '../labs/lab-progress.store';
import { ProgressStore } from '../progress/progress.store';
import { CLOCK, NETOPS_DB } from '../storage/netops-db';

export const BACKUP_FORMAT = 'netops-academy-backup';
export const BACKUP_VERSION = 1;
/** Hard cap on imported file size, checked before parsing. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.iso.datetime(),
  data: z.object({
    profile: z.nullable(profileSchema),
    lessons: z.array(lessonProgressSchema).check(z.maxLength(10_000)),
    mastery: z.array(worldMasterySchema).check(z.maxLength(100)),
    reviewCards: z.array(reviewCardSchema).check(z.maxLength(50_000)),
    /** Added with the labs catalog; older backups have none. */
    labs: z.optional(z.array(labRecordSchema).check(z.maxLength(5_000))),
  }),
});

export type Backup = z.infer<typeof backupSchema>;
export type ImportResult = { ok: true } | { ok: false; error: string };

/** Export/import of local progress — the student's only backup, since nothing is stored remotely. */
@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly db = inject(NETOPS_DB);
  private readonly now = inject(CLOCK);
  private readonly store = inject(ProgressStore);
  private readonly learning = inject(LearningStore);
  private readonly labs = inject(LabProgressStore);

  async createBackup(): Promise<Backup> {
    const [profile, lessons, mastery, reviewCards, labs] = await Promise.all([
      this.db.profile.get('me'),
      this.db.lessons.toArray(),
      this.db.mastery.toArray(),
      this.db.reviewCards.toArray(),
      this.db.labs.toArray(),
    ]);
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: this.now().toISOString(),
      data: { profile: profile ?? null, lessons, mastery, reviewCards, labs },
    };
  }

  /** Triggers a browser download of the backup JSON file. */
  async downloadBackup(): Promise<void> {
    const backup = await this.createBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = `netops-academy-backup-${backup.exportedAt.slice(0, 10)}.json`;
      link.click();
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** Validates a backup and, only if fully valid, replaces all local progress with it. */
  async importBackup(text: string): Promise<ImportResult> {
    if (new Blob([text]).size > MAX_BACKUP_BYTES) {
      return { ok: false, error: 'That file is too large to be a NetOps Academy backup.' };
    }

    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }

    const parsed = backupSchema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue?.path.length ? ` (at ${issue.path.join('.')})` : '';
      return {
        ok: false,
        error: `That file is not a valid NetOps Academy backup${where}: ${issue?.message ?? 'unknown problem'}.`,
      };
    }

    const { data } = parsed.data;
    try {
      await this.db.transaction('rw', this.db.tables, async () => {
        await Promise.all(this.db.tables.map((table) => table.clear()));
        if (data.profile) await this.db.profile.put(data.profile);
        await this.db.lessons.bulkPut(data.lessons);
        await this.db.mastery.bulkPut(data.mastery);
        await this.db.reviewCards.bulkPut(data.reviewCards);
        await this.db.labs.bulkPut(data.labs ?? []);
      });
    } catch (error) {
      console.error('[BackupService] Import failed; local data was left unchanged', error);
      return {
        ok: false,
        error: 'Could not save the backup in this browser. Nothing was changed.',
      };
    }

    await Promise.all([this.store.load(), this.learning.load(), this.labs.load()]);
    return { ok: true };
  }
}
