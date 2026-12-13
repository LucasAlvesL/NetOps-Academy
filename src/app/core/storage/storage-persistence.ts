import { Injectable, signal } from '@angular/core';

export type PersistenceState = 'unknown' | 'persisted' | 'best-effort' | 'unsupported';

/**
 * Browsers may evict IndexedDB data under storage pressure. Asking for persistent storage
 * protects the student's local-only progress. Export/import remains the real backup.
 */
@Injectable({ providedIn: 'root' })
export class StoragePersistence {
  private readonly stateSignal = signal<PersistenceState>('unknown');
  readonly state = this.stateSignal.asReadonly();

  async refresh(): Promise<void> {
    const storage = this.storageManager();
    if (!storage) {
      this.stateSignal.set('unsupported');
      return;
    }
    this.stateSignal.set((await storage.persisted()) ? 'persisted' : 'best-effort');
  }

  async request(): Promise<PersistenceState> {
    const storage = this.storageManager();
    if (!storage) {
      this.stateSignal.set('unsupported');
      return 'unsupported';
    }
    const granted = await storage.persist();
    this.stateSignal.set(granted ? 'persisted' : 'best-effort');
    return this.stateSignal();
  }

  private storageManager(): StorageManager | null {
    if (typeof navigator === 'undefined' || !navigator.storage) return null;
    const storage = navigator.storage;
    return typeof storage.persist === 'function' && typeof storage.persisted === 'function'
      ? storage
      : null;
  }
}
