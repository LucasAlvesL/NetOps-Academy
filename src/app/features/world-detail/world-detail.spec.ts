import { MISSIONS } from '../../content/catalog';
import { missionParts } from './world-detail';

describe('missionParts', () => {
  it('lists the parts of the learning loop a mission covers, in order', () => {
    const withLab = MISSIONS.find((m) => (m.challenges ?? []).length > 0);
    if (!withLab) throw new Error('needs a mission with a lab');
    const parts = missionParts(withLab);
    expect(parts).toContain('Lab challenge');
    expect(parts.indexOf('Learn')).toBeLessThan(parts.indexOf('Lab challenge'));
  });
});
