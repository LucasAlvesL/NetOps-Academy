import { Injectable, computed, inject, signal } from '@angular/core';
import { MASTERY_THRESHOLD, WORLDS, World, WorldId } from '../../content/worlds';
import { CLOCK, NETOPS_DB } from '../storage/netops-db';
import { EMPTY_STREAK, Profile, callsignError } from './progress.model';
import { rankForXp } from './ranks';
import { nextStreak, toDayKey } from './streak';
import { isWorldUnlocked } from './unlock';

export interface WorldStatus {
  readonly world: World;
  /** Best mastery score, 0..1. */
  readonly mastery: number;
  readonly unlocked: boolean;
  readonly mastered: boolean;
}

/**
 * Signal-based store for the student's local progress.
 * Every write goes to IndexedDB first; state signals update only after the write succeeds.
 */
@Injectable({ providedIn: 'root' })
export class ProgressStore {
  private readonly db = inject(NETOPS_DB);
  private readonly now = inject(CLOCK);

  private readonly profileState = signal<Profile | null>(null);
  private readonly masteryState = signal<ReadonlyMap<WorldId, number>>(new Map());
  private readonly storageErrorState = signal<string | null>(null);

  readonly profile = this.profileState.asReadonly();
  readonly storageError = this.storageErrorState.asReadonly();
  readonly hasProfile = computed(() => this.profileState() !== null);
  readonly rank = computed(() => rankForXp(this.profileState()?.xp ?? 0));

  readonly worlds = computed<readonly WorldStatus[]>(() => {
    const mastery = this.masteryState();
    return WORLDS.map((world, index) => {
      const score = mastery.get(world.id) ?? 0;
      return {
        world,
        mastery: score,
        unlocked: isWorldUnlocked(index, mastery),
        mastered: score >= MASTERY_THRESHOLD,
      };
    });
  });

  readonly masteredCount = computed(() => this.worlds().filter((w) => w.mastered).length);

  /** Loads persisted progress. Never throws: storage failures surface via `storageError`. */
  async load(): Promise<void> {
    try {
      const [profile, mastery] = await Promise.all([
        this.db.profile.get('me'),
        this.db.mastery.toArray(),
      ]);
      this.profileState.set(profile ?? null);
      this.masteryState.set(new Map(mastery.map((m) => [m.worldId, m.score])));
      this.storageErrorState.set(null);
    } catch (error) {
      console.error('[ProgressStore] Failed to load local progress', error);
      this.storageErrorState.set(
        'This browser blocked local storage, so your progress cannot be saved. ' +
          'Private or incognito windows often do this.',
      );
    }
  }

  async createProfile(callsign: string): Promise<Profile> {
    const error = callsignError(callsign);
    if (error) throw new Error(error);
    const now = this.now();
    const profile: Profile = {
      id: 'me',
      callsign: callsign.trim(),
      createdAt: now.toISOString(),
      xp: 0,
      streak: nextStreak(EMPTY_STREAK, toDayKey(now)),
    };
    await this.db.profile.put(profile);
    this.profileState.set(profile);
    return profile;
  }

  /** Awards XP for real work and counts today towards the activity streak. */
  async awardXp(amount: number): Promise<void> {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new RangeError(`XP award must be a positive integer, got ${amount}`);
    }
    const current = this.requireProfile();
    const updated: Profile = {
      ...current,
      xp: current.xp + amount,
      streak: nextStreak(current.streak, toDayKey(this.now())),
    };
    await this.db.profile.put(updated);
    this.profileState.set(updated);
  }

  /** Records a mastery result. Keeps the best score so a bad retry never re-locks a world. */
  async recordWorldMastery(worldId: WorldId, score: number): Promise<void> {
    if (!Number.isFinite(score) || score < 0 || score > 1) {
      throw new RangeError(`Mastery score must be within 0..1, got ${score}`);
    }
    const best = Math.max(this.masteryState().get(worldId) ?? 0, score);
    await this.db.mastery.put({ worldId, score: best, updatedAt: this.now().toISOString() });
    this.masteryState.update((previous) => new Map(previous).set(worldId, best));
  }

  /** Deletes all local progress. */
  async resetAll(): Promise<void> {
    await this.db.transaction('rw', this.db.tables, async () => {
      await Promise.all(this.db.tables.map((table) => table.clear()));
    });
    this.profileState.set(null);
    this.masteryState.set(new Map());
  }

  private requireProfile(): Profile {
    const profile = this.profileState();
    if (!profile) throw new Error('No profile: complete onboarding first.');
    return profile;
  }
}
