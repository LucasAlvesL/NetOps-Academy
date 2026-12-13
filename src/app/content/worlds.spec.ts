import { WORLD_IDS, WORLDS, findWorld } from './worlds';

describe('WORLDS curriculum', () => {
  it('lists every world id exactly once, in order', () => {
    expect(WORLDS.map((w) => w.id)).toEqual([...WORLD_IDS]);
  });

  it('numbers worlds by their position', () => {
    WORLDS.forEach((world, i) => expect(world.index).toBe(i));
  });

  it('gives every world topics and a boss scenario', () => {
    for (const world of WORLDS) {
      expect(world.topics.length).toBeGreaterThan(0);
      expect(world.boss.trim()).not.toBe('');
    }
  });

  it('finds worlds by id and rejects unknown ids', () => {
    expect(findWorld('w3')?.title).toBe('Routing');
    expect(findWorld('w99')).toBeUndefined();
    expect(findWorld(null)).toBeUndefined();
  });
});
