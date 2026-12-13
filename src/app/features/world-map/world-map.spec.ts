import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProgressStore } from '../../core/progress/progress.store';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { WorldMap } from './world-map';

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

  it('points the current objective at the first unmastered world', async () => {
    await store.recordWorldMastery('w0', 0.9);
    const el = await render();
    expect(el.querySelector('#objective-heading')?.textContent).toContain('World 1');
    expect(el.querySelectorAll('.world h3 a').length).toBe(2);
    expect(el.querySelector('.world.mastered .badge')?.textContent).toContain('Mastered');
  });
});
