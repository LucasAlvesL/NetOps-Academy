import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProgressStore } from '../../core/progress/progress.store';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { WorldMap, columnsFor, snakeCell, snakePath } from './world-map';

describe('WorldMap', () => {
  let ctx: TestDbContext;
  let store: ProgressStore;

  beforeEach(async () => {
    ctx = provideTestDb();
    TestBed.configureTestingModule({ imports: [WorldMap], providers: [provideRouter([])] });
    store = TestBed.inject(ProgressStore);
    await store.load();
    await store.createProfile('ghost');
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(WorldMap);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows all ten worlds with only the bootcamp linked', async () => {
    const el = await render();
    expect(el.querySelectorAll('.world').length).toBe(10);
    const links = el.querySelectorAll('.world h3 a');
    expect(links.length).toBe(1);
    expect(links[0]?.getAttribute('href')).toBe('/world/w0');
    expect(el.querySelectorAll('.world.locked').length).toBe(9);
  });

  it('sends "Next up" straight to the first mission, not just the briefing', async () => {
    const el = await render();
    const start = el.querySelector('.next a.btn-primary');
    expect(start?.textContent).toContain('Start mission');
    expect(start?.getAttribute('href')).toMatch(/^\/world\/w0\/mission\//);
    expect(el.querySelector('.world.current h3 a')?.getAttribute('href')).toBe('/world/w0');
  });

  it('points the current objective at the first unmastered world', async () => {
    await store.recordWorldMastery('w0', 0.9);
    const el = await render();
    expect(el.querySelector('#objective-heading')?.textContent).toContain('World 1');
    expect(el.querySelectorAll('.world h3 a').length).toBe(2);
    expect(el.querySelector('.world.mastered .badge')?.textContent).toContain('Mastered');
  });
});

describe('winding world path', () => {
  it('fills rows left to right, then right to left', () => {
    const cells = [0, 1, 2, 3, 4, 5, 6].map((i) => snakeCell(i, 3));
    expect(cells.map((c) => `${c.row}:${c.col}`)).toEqual([
      '0:0',
      '0:1',
      '0:2',
      '1:2',
      '1:1',
      '1:0',
      '2:0',
    ]);
    expect([1200, 800, 500, 300].map(columnsFor)).toEqual([4, 3, 2, 1]);
  });

  it('waves between nodes and loops past the row end, with no corners', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 100, y: 0 }, // row 0, left to right
      { x: 100, y: 50 },
      { x: 0, y: 50 }, // row 1, right to left
      { x: 0, y: 100 },
    ];
    expect(snakePath(pts, 2, 30, 10)).toBe(
      'M0 0 C50 -10 50 10 100 0 C130 -6 130 56 100 50 C50 40 50 60 0 50 C-30 44 -30 106 0 100',
    );
    // Smooth at the first turn: (100,0) sits on the line from (50,10) to (130,-6).
    expect((0 - 10) / (100 - 50)).toBeCloseTo((-6 - 0) / (130 - 100));
    // One column: the road wiggles sideways instead.
    expect(snakePath(pts.slice(0, 2), 1, 30, 10)).toBe('M0 0 C60 0 40 0 100 0');
    expect(snakePath([], 4, 30)).toBe('');
  });
});
