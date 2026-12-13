import { WorkerRequest, WorkerResponse } from './lab-protocol';
import { LAB_REQUEST_TIMEOUT_MS, WorkerLabSession } from './lab-session';

/** Minimal stand-in for a Worker: records posted messages and lets tests reply. */
class FakeWorker extends EventTarget {
  readonly sent: WorkerRequest[] = [];
  terminated = false;

  postMessage(message: WorkerRequest): void {
    this.sent.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  reply(response: WorkerResponse): void {
    this.dispatchEvent(new MessageEvent('message', { data: response }));
  }

  crash(message: string): void {
    const event = new Event('error') as Event & { message: string };
    event.message = message;
    this.dispatchEvent(event);
  }
}

describe('WorkerLabSession', () => {
  let worker: FakeWorker;
  let session: WorkerLabSession;

  beforeEach(() => {
    worker = new FakeWorker();
    session = new WorkerLabSession(worker as unknown as Worker);
  });

  afterEach(() => vi.useRealTimers());

  it('matches responses to requests by id, in any order', async () => {
    const first = session.request({ type: 'inspect', seq: 1 });
    const second = session.request({ type: 'inspect', seq: 2 });
    expect(worker.sent.map((m) => m.id)).toEqual([1, 2]);
    worker.reply({ id: 2, ok: true, value: 'two' });
    worker.reply({ id: 1, ok: true, value: 'one' });
    await expect(first).resolves.toBe('one');
    await expect(second).resolves.toBe('two');
  });

  it('turns worker errors into rejected promises', async () => {
    const pending = session.request({ type: 'grade' });
    worker.reply({ id: 1, ok: false, error: 'The lab has not been started' });
    await expect(pending).rejects.toThrow('The lab has not been started');
  });

  it('times out when the simulation does not answer', async () => {
    vi.useFakeTimers();
    const pending = session.request({ type: 'grade' });
    vi.advanceTimersByTime(LAB_REQUEST_TIMEOUT_MS);
    await expect(pending).rejects.toThrow('took too long');
  });

  it('fails every pending request if the worker crashes', async () => {
    const pending = session.request({ type: 'grade' });
    worker.crash('boom');
    await expect(pending).rejects.toThrow('boom');
  });

  it('terminates the worker on dispose and refuses new requests', async () => {
    const pending = session.request({ type: 'grade' });
    session.dispose();
    expect(worker.terminated).toBe(true);
    await expect(pending).rejects.toThrow('ended');
    await expect(session.request({ type: 'grade' })).rejects.toThrow('ended');
  });
});
