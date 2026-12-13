/// <reference lib="webworker" />
import { WorkerRequest, WorkerResponse } from './lab-protocol';
import { LabRuntime } from './lab-runtime';

/**
 * Runs the network simulation off the main thread, so a large lab (or a broadcast storm hitting
 * the event limit) never freezes the page.
 */
const runtime = new LabRuntime();

addEventListener('message', ({ data }: MessageEvent<WorkerRequest>) => {
  let response: WorkerResponse;
  try {
    response = { id: data.id, ok: true, value: runtime.handle(data) };
  } catch (error) {
    response = {
      id: data.id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  postMessage(response);
});
