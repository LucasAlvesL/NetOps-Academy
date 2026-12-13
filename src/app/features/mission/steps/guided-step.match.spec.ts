import { GuidedTask } from '../../../learning/mission.model';
import { completesTask, normalizeCommand, taskNudge } from './guided-step.match';

const TASK: GuidedTask = {
  device: 'r1',
  command: 'show ip interface brief',
  why: 'See every interface.',
  explain: 'Status and protocol columns.',
  accept: ['sh ip int br'],
};

describe('guided task matching', () => {
  it('normalizes spacing and case', () => {
    expect(normalizeCommand('  Show   IP route ')).toBe('show ip route');
  });

  it('accepts the command or an alias, on the right device only', () => {
    expect(completesTask(TASK, 'r1', 'show  ip interface BRIEF')).toBe(true);
    expect(completesTask(TASK, 'r1', 'sh ip int br')).toBe(true);
    expect(completesTask(TASK, 'r2', 'show ip interface brief')).toBe(false);
    expect(completesTask(TASK, 'r1', 'show ip route')).toBe(false);
  });

  it('explains why a near-miss did not count, and stays quiet otherwise', () => {
    expect(taskNudge(TASK, 'r1', 'sh ip int br')).toBeNull();
    expect(taskNudge(TASK, 'r2', 'show ip interface brief')).toContain('This step needs **r1**');
    expect(taskNudge(TASK, 'r1', 'show ip int')).toContain('`show ip interface brief`');
    expect(taskNudge(TASK, 'r1', 'ping 10.0.0.1')).toBeNull();
  });
});
