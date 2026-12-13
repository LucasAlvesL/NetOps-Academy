import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LABS } from '../../content/catalog';
import { LabProgressStore } from '../../core/labs/lab-progress.store';
import { ProgressStore } from '../../core/progress/progress.store';
import { TestDbContext, provideTestDb } from '../../testing/test-db';
import { LabsCatalog } from './labs-catalog';

describe('LabsCatalog', () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = provideTestDb();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    await TestBed.inject(ProgressStore).load();
  });

  afterEach(async () => {
    await ctx.db.delete();
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(LabsCatalog);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const rows = (el: HTMLElement): number => el.querySelectorAll('tbody tr').length;

  it('lists every lab with world-qualified links', async () => {
    const el = await render();
    expect(rows(el)).toBe(LABS.length);
    const first = el.querySelector<HTMLAnchorElement>('tbody a.title');
    expect(first?.getAttribute('href')).toBe(`/labs/${LABS[0]?.key}`);
  });

  it('filters by difficulty, topic and status', async () => {
    const labs = TestBed.inject(LabProgressStore);
    const target = LABS.find((e) => e.lab.difficulty === 'hard');
    if (!target) throw new Error('needs a hard lab');
    await labs.recordRun(target.key, {
      passed: true,
      hintsUsed: 0,
      revealed: false,
      elapsedMs: null,
      awardXp: null,
    });
    const fixture = TestBed.createComponent(LabsCatalog);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const select = (label: string, value: string): void => {
      const s = el.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`);
      if (!s) throw new Error(label);
      s.value = value;
      s.dispatchEvent(new Event('change'));
    };

    select('Difficulty', 'hard');
    await fixture.whenStable();
    expect(rows(el)).toBe(LABS.filter((e) => e.lab.difficulty === 'hard').length);

    select('Status', 'solved');
    await fixture.whenStable();
    expect(rows(el)).toBe(1);
    expect(el.querySelector('.solved')?.textContent).toMatch(/1\s*\/\s*\d+ solved/);

    select('Status', 'all');
    select('Difficulty', 'all');
    const tag = el.querySelector<HTMLButtonElement>('.tags button');
    tag?.click();
    await fixture.whenStable();
    expect(rows(el)).toBe(
      LABS.filter((e) => e.lab.tags.includes(tag?.textContent?.trim() ?? '')).length,
    );
  });
});
