import { describe, expect, it } from 'vitest';
import { runCommand } from './cli/cli';
import { networkSnapshot } from './snapshot';
import { lan } from './testing/lan';

describe('networkSnapshot', () => {
  it('describes devices, addresses, ports and links as plain data', () => {
    const sim = lan();
    runCommand(sim, 'pc1', 'ip route add default via 10.0.0.1');
    const snap = networkSnapshot(sim);
    expect(JSON.parse(JSON.stringify(snap))).toEqual(snap);

    const pc1 = snap.devices.find((d) => d.id === 'pc1');
    expect(pc1).toMatchObject({ kind: 'host', address: '10.0.0.10/24', gateway: '10.0.0.1' });
    expect(pc1?.ports).toEqual([{ name: 'eth0', status: 'connected' }]);

    const sw1 = snap.devices.find((d) => d.id === 'sw1');
    expect(sw1?.mac).toBeNull();
    expect(sw1?.ports.find((p) => p.name === 'Fa0/4')?.status).toBe('notconnect');

    expect(snap.links).toContainEqual(
      expect.objectContaining({ a: 'pc1:eth0', b: 'sw1:Fa0/1', up: true }),
    );
  });
});
