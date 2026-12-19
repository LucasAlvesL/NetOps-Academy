import { W0_MISSIONS } from '../content/w0/w0-missions';
import { LabStep } from '../learning/mission.model';
import { LabRuntime } from './lab-runtime';
import { InlineLabSession } from './lab-session';

// Labs live in a mission's steps or, once moved to the Labs section, in its challenges.
const found = W0_MISSIONS.flatMap((m) => [...m.steps, ...(m.challenges ?? [])]).find(
  (s): s is LabStep => s.kind === 'lab',
);
if (!found) throw new Error('World 0 needs a lab');
const lab: LabStep = found;

describe('LabRuntime', () => {
  it('starts with a snapshot and no traffic', () => {
    const update = new LabRuntime().start(lab);
    expect(update.snapshot.devices.map((d) => d.id).sort()).toEqual(['pc1', 'pc2', 'sw1']);
    expect(update.frames).toEqual([]);
    expect(update.activeLinks).toEqual([]);
  });

  it('reports only the frames captured since the previous update', () => {
    const runtime = new LabRuntime();
    runtime.start(lab);
    const ping = runtime.command('pc1', 'ping -c 1 10.0.0.20');
    expect(ping.result.output.join('\n')).toContain('Destination Host Unreachable');
    expect(ping.frames.length).toBeGreaterThan(0);
    expect(ping.frames.every((f) => f.protocol === 'ARP')).toBe(true);
    expect(ping.frames[0]?.info).toBe('Request who-has 10.0.0.20 tell 10.0.0.10');
    expect(ping.activeLinks.length).toBeGreaterThan(0);

    const quiet = runtime.command('pc1', 'ip addr');
    expect(quiet.frames).toEqual([]);
  });

  it('decodes a captured frame on request and restarts cleanly', () => {
    const runtime = new LabRuntime();
    runtime.start(lab);
    runtime.command('pc2', 'ip addr add 10.0.0.20/24 dev eth0');
    const ping = runtime.command('pc1', 'ping -c 1 10.0.0.20');
    const echo = ping.frames.find((f) => f.protocol === 'ICMP');
    expect(echo?.info).toMatch(/^Echo \(ping\) request {2}id=0x[0-9a-f]{4}, seq=1, ttl=64$/);
    const inspected = runtime.inspect(echo?.seq ?? -1);
    expect(inspected?.length).toBe(98);
    expect(runtime.inspect(999_999)).toBeNull();

    expect(runtime.grade().report.passed).toBe(true);
    const restarted = runtime.start(lab);
    expect(restarted.snapshot.devices.find((d) => d.id === 'pc2')?.address).toBeNull();
  });

  it('previews objectives on a copy, ticking a ping objective only once the student pinged', () => {
    const runtime = new LabRuntime();
    runtime.start(lab);
    const marks = (): boolean[] => runtime.preview().results.map((r) => r.passed);
    expect(marks()).toEqual([false, false, false]);

    // Configuring pc2 makes the pings possible, but nobody has tested them yet.
    runtime.command('pc2', 'ip addr add 10.0.0.20/24 dev eth0');
    expect(marks()).toEqual([true, false, false]);
    // The preview's own probe pings ran on the copy: nothing new reached the live capture.
    expect(runtime.command('pc1', 'ip addr').frames).toEqual([]);

    runtime.command('pc1', 'ping -c 1 10.0.0.20');
    expect(marks()).toEqual([true, true, false]);
    runtime.command('pc2', 'ping -c 1 10.0.0.10');
    expect(runtime.preview().passed).toBe(true);

    runtime.start(lab);
    expect(marks()).toEqual([false, false, false]);
  });

  it('serves requests through a session, rejecting errors', async () => {
    const session = new InlineLabSession();
    await expect(session.request({ type: 'grade' })).rejects.toThrow('not been started');
    const update = await session.request({ type: 'start', lab });
    expect(update.snapshot.links).toHaveLength(2);
    const response = await session.request({ type: 'command', device: 'pc1', line: 'ip addr' });
    expect(response.result.ok).toBe(true);
  });

  it('completes commands without touching the network, and runs guided steps ungraded', async () => {
    const runtime = new LabRuntime();
    runtime.start(lab);
    expect(runtime.complete('pc1', 'pi').common).toBe('ng ');
    expect(runtime.complete('sw1', 'show ').candidates.map((c) => c.label)).toContain('mac');
    expect(runtime.command('pc1', 'ip addr').frames).toEqual([]);

    const session = new InlineLabSession();
    await session.request({
      type: 'start',
      lab: {
        kind: 'guided',
        id: 'g',
        conceptId: lab.conceptId,
        title: 'Try it',
        objective: 'Look around',
        scenario: lab.scenario,
        consoles: ['pc1'],
        tasks: [{ device: 'pc1', command: 'ip addr', why: 'See it.', explain: 'Done.' }],
      },
    });
    const completion = await session.request({ type: 'complete', device: 'pc1', line: 'ip n' });
    expect(completion.candidates.map((c) => c.label)).toEqual(['neigh']);
    await expect(session.request({ type: 'grade' })).rejects.toThrow('not graded');
  });
});
