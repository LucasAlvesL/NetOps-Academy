import { NetworkSnapshot } from '@netops/sim-engine';
import { VIEW_HEIGHT, VIEW_WIDTH, layoutTopology, peerOf } from './topology-layout';

function snapshot(
  devices: [string, 'host' | 'switch' | 'router'][],
  links: [string, string][],
): NetworkSnapshot {
  return {
    now: 0,
    framesTransmitted: 0,
    devices: devices.map(([id, kind]) => ({
      id,
      name: id,
      kind,
      mac: null,
      address: null,
      gateway: null,
      ports: [],
      interfaces: [],
      prompt: `${id}#`,
    })),
    links: links.map(([a, b], i) => ({ id: `l${i}`, a, b, up: true, errDisabled: false })),
  };
}

describe('layoutTopology', () => {
  it('puts switches above the hosts cabled to them', () => {
    const positions = layoutTopology(
      snapshot(
        [
          ['sw1', 'switch'],
          ['pc1', 'host'],
          ['pc2', 'host'],
        ],
        [
          ['pc1:eth0', 'sw1:Fa0/1'],
          ['pc2:eth0', 'sw1:Fa0/2'],
        ],
      ),
    );
    const sw = positions.get('sw1');
    const pc1 = positions.get('pc1');
    const pc2 = positions.get('pc2');
    expect(sw && pc1 && pc2).toBeTruthy();
    if (!sw || !pc1 || !pc2) return;
    expect(pc1.y).toBeGreaterThan(sw.y);
    expect(pc1.x).toBeLessThan(sw.x);
    expect(pc2.x).toBeGreaterThan(sw.x);
    expect(sw.x).toBe(VIEW_WIDTH / 2);
  });

  it('keeps every device inside the view and honours pinned positions', () => {
    const many = Array.from({ length: 12 }, (_, i): [string, 'host'] => [`pc${i}`, 'host']);
    const positions = layoutTopology(
      snapshot(
        [['sw1', 'switch'], ...many],
        many.map(([id], i) => [`${id}:eth0`, `sw1:Fa0/${i}`]),
      ),
      { pc0: { x: 10, y: 10 } },
    );
    for (const point of positions.values()) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(VIEW_WIDTH);
      expect(point.y).toBeLessThanOrEqual(VIEW_HEIGHT);
    }
    expect(positions.get('pc0')).toEqual({ x: 10, y: 10 });
  });

  it('places hosts without a switch in the middle row', () => {
    const positions = layoutTopology(
      snapshot(
        [
          ['pc1', 'host'],
          ['pc2', 'host'],
        ],
        [['pc1:eth0', 'pc2:eth0']],
      ),
    );
    expect(positions.get('pc1')?.y).toBe(VIEW_HEIGHT / 2);
  });

  it('finds the device on the other end of a link', () => {
    expect(peerOf({ a: 'pc1:eth0', b: 'sw1:Fa0/1' }, 'pc1')).toBe('sw1');
    expect(peerOf({ a: 'pc1:eth0', b: 'sw1:Fa0/1' }, 'sw1')).toBe('pc1');
    expect(peerOf({ a: 'pc1:eth0', b: 'sw1:Fa0/1' }, 'pc9')).toBeNull();
  });

  it('puts routers above switches, and hosts with no switch under their router', () => {
    const positions = layoutTopology(
      snapshot(
        [
          ['r1', 'router'],
          ['sw1', 'switch'],
          ['pc1', 'host'],
          ['pc2', 'host'],
        ],
        [
          ['r1:Gi0/0', 'sw1:Fa0/8'],
          ['pc1:eth0', 'sw1:Fa0/1'],
          ['pc2:eth0', 'r1:Gi0/1'],
        ],
      ),
    );
    const y = (id: string): number => positions.get(id)?.y ?? NaN;
    expect(y('r1')).toBeLessThan(y('sw1'));
    expect(y('sw1')).toBeLessThan(y('pc1'));
    expect(y('pc2')).toBe(y('pc1'));
    expect(positions.get('pc2')?.x).toBe(positions.get('r1')?.x);
  });
});
