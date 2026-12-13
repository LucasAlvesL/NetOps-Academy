import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { ProgressStore } from './core/progress/progress.store';
import { TestDbContext, provideTestDb } from './testing/test-db';

describe('App shell', () => {
  let ctx: TestDbContext;
  let store: ProgressStore;

  beforeEach(async () => {
    ctx = provideTestDb();
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] });
    store = TestBed.inject(ProgressStore);
    await store.load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('offers a skip link to the main content', async () => {
    const el = await render();
    const skip = el.querySelector<HTMLAnchorElement>('.skip-link');
    expect(skip?.getAttribute('href')).toBe('#main');
    expect(el.querySelector('main#main')).not.toBeNull();
  });

  it('hides navigation until the student has enlisted', async () => {
    const el = await render();
    expect(el.querySelector('nav')).toBeNull();
  });

  it('shows navigation, callsign and rank after enlisting', async () => {
    await store.createProfile('ghost');
    const el = await render();
    expect(el.querySelector('nav')).not.toBeNull();
    expect(el.querySelector('.operator')?.textContent).toContain('ghost');
    expect(el.querySelector('.operator')?.textContent).toContain('Recruit');
  });
});
