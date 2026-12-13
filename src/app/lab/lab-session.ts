import { InjectionToken } from '@angular/core';
import { LabRequest, LabResponseMap, WorkerRequest, WorkerResponse } from './lab-protocol';
import type { LabRuntime } from './lab-runtime';

/** A running lab, wherever it executes. Every call is asynchronous. */
export interface LabSession {
  request<T extends LabRequest>(request: T): Promise<LabResponseMap[T['type']]>;
  dispose(): void;
}

export const LAB_REQUEST_TIMEOUT_MS = 15_000;

/**
 * Runs the lab on the calling thread. Used by tests and by browsers without Web Workers.
 * The engine is loaded on first use, so normal (worker) visitors never download it twice.
 */
export class InlineLabSession implements LabSession {
  private runtime: Promise<LabRuntime> | null = null;

  async request<T extends LabRequest>(request: T): Promise<LabResponseMap[T['type']]> {
    this.runtime ??= import('./lab-runtime').then((m) => new m.LabRuntime());
    const runtime = await this.runtime;
    try {
      return runtime.handle(request);
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  dispose(): void {
    // Nothing to release.
  }
}

interface Pending {
  resolve(value: unknown): void;
  reject(error: Error): void;
  timer: ReturnType<typeof setTimeout>;
}

/** Runs the lab in a dedicated Web Worker. */
export class WorkerLabSession implements LabSession {
  private readonly pending = new Map<number, Pending>();
  private nextId = 1;
  private disposed = false;

  constructor(private readonly worker: Worker) {
    worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
      const response = event.data;
      const entry = this.pending.get(response.id);
      if (!entry) return;
      this.pending.delete(response.id);
      clearTimeout(entry.timer);
      if (response.ok) entry.resolve(response.value);
      else entry.reject(new Error(response.error));
    });
    worker.addEventListener('error', (event) => {
      this.failAll(new Error(event.message || 'The lab worker crashed'));
    });
  }

  request<T extends LabRequest>(request: T): Promise<LabResponseMap[T['type']]> {
    if (this.disposed) return Promise.reject(new Error('The lab session has ended'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('The simulation took too long to respond'));
      }, LAB_REQUEST_TIMEOUT_MS);
      this.pending.set(id, {
        resolve: (value) => resolve(value as LabResponseMap[T['type']]),
        reject,
        timer,
      });
      const message: WorkerRequest = { ...request, id };
      this.worker.postMessage(message);
    });
  }

  dispose(): void {
    this.disposed = true;
    this.worker.terminate();
    this.failAll(new Error('The lab session has ended'));
  }

  private failAll(error: Error): void {
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    this.pending.clear();
  }
}

/** Creates a session for each lab. Uses a Web Worker when the browser supports one. */
export const LAB_SESSION_FACTORY = new InjectionToken<() => LabSession>('LAB_SESSION_FACTORY', {
  providedIn: 'root',
  factory: () => () =>
    typeof Worker === 'undefined'
      ? new InlineLabSession()
      : new WorkerLabSession(
          new Worker(new URL('./lab.worker', import.meta.url), { type: 'module' }),
        ),
});
