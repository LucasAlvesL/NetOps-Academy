import { VIEW_HEIGHT, VIEW_WIDTH } from '../../../lab/topology-layout';
import { cropBox, nameSpot, portLabel } from './topology-view';

describe('cropBox', () => {
  const box = (pts: { x: number; y: number }[]) =>
    cropBox(pts).split(' ').map(Number) as [number, number, number, number];

  it('crops a small network to the devices plus label room', () => {
    const [x, y, w, h] = box([
      { x: 400, y: 130 },
      { x: 330, y: 320 },
      { x: 470, y: 320 },
    ]);
    expect(x).toBeLessThanOrEqual(330 - 28);
    expect(x + w).toBeGreaterThanOrEqual(470 + 28);
    expect(w).toBeLessThan(VIEW_WIDTH);
    expect(y).toBeLessThan(130 - 20);
    expect(y + h).toBeGreaterThan(320 + 56);
  });

  it('never grows past the full layout', () => {
    const [x, y, w, h] = box([
      { x: 0, y: 0 },
      { x: VIEW_WIDTH, y: VIEW_HEIGHT },
    ]);
    expect([x, y, w, h]).toEqual([0, 0, VIEW_WIDTH, VIEW_HEIGHT]);
  });

  it('keeps a minimum size for a single device', () => {
    const [, , w, h] = box([{ x: 400, y: 200 }]);
    expect([w, h]).toEqual([360, 260]);
  });
});

const SWITCH = { x: 48, y: 20 };

describe('portLabel', () => {
  it('puts a label on a downward cable below the box, not on it', () => {
    const p = portLabel({ x: 400, y: 130 }, { x: 400, y: 320 }, SWITCH);
    expect(p.x).toBe(400);
    expect(p.y).toBeGreaterThan(130 + SWITCH.y + 12);
  });

  it('puts a label on a sideways cable clear of the box edge, growing away from it', () => {
    const p = portLabel({ x: 200, y: 130 }, { x: 600, y: 130 }, SWITCH);
    expect(p.x - 200).toBeGreaterThan(SWITCH.x);
    expect(p.anchor).toBe('start');
  });

  it('anchors two cables fanning out of one switch on opposite sides', () => {
    const left = portLabel({ x: 400, y: 130 }, { x: 330, y: 320 }, SWITCH);
    const right = portLabel({ x: 400, y: 130 }, { x: 470, y: 320 }, SWITCH);
    expect([left.anchor, right.anchor]).toEqual(['end', 'start']);
  });

  it('never goes past the middle of a short cable', () => {
    const p = portLabel({ x: 0, y: 0 }, { x: 0, y: 40 }, SWITCH);
    expect(p.y - 4).toBeLessThanOrEqual(20);
  });
});

describe('nameSpot', () => {
  it('prefers the top-right corner when cables only go down', () => {
    const spot = nameSpot(SWITCH, [{ x: 0, y: 1 }]);
    expect(spot.anchor).toBe('start');
    expect(spot.y).toBeLessThan(0);
  });

  it('avoids the corner a cable leaves through', () => {
    const upRight = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };
    const spot = nameSpot(SWITCH, [upRight, { x: 0, y: 1 }]);
    expect(spot.anchor).toBe('end');
    expect(spot.y).toBeLessThan(0);
  });
});
