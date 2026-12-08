import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CLOCK } from '../../core/date/clock';
import { CategoryRepository } from '../../core/db/category.repository';
import { ExpenseRepository } from '../../core/db/expense.repository';
import { FinanceDb } from '../../core/db/finance-db';
import { SettingsRepository } from '../../core/db/settings.repository';
import { provideTestDb, until } from '../../core/db/testing';
import { StatsPage } from './stats.page';

describe('StatsPage', () => {
  let db: FinanceDb;

  async function setup(payday = 1, today = '2026-12-08') {
    const now = new Date(`${today}T10:00:00Z`);
    const test = provideTestDb();
    db = test.db;
    TestBed.configureTestingModule({ providers: [...test.providers, provideRouter([]), { provide: CLOCK, useValue: () => now }] });
    const categories = TestBed.inject(CategoryRepository);
    await categories.seedDefaultsIfEmpty();
    const settings = TestBed.inject(SettingsRepository);
    await settings.setPayday(payday);
    const cats = await db.categories.toArray();
    const id = (name: string) => cats.find((c) => c.name === name)!.id;
    const repo = TestBed.inject(ExpenseRepository);
    const add = (amountKopecks: number, category: string, date: string) => repo.add({ amountKopecks, categoryId: id(category), date });

    const make = () => {
      const fixture = TestBed.createComponent(StatsPage);
      const el = fixture.nativeElement as HTMLElement;
      const text = (testId: string) =>
        el.querySelector(`[data-testid="${testId}"]`)?.textContent!.replace(/\s+/g, ' ').trim() ?? null;
      const settle = (predicate: () => boolean) =>
        until(
          () => {
            fixture.detectChanges();
            return predicate();
          },
          (ok) => ok,
        );
      const tap = (testId: string) => el.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click();
      const disabled = (testId: string) => el.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.disabled;
      const rows = () =>
        [...el.querySelectorAll('[data-testid="stats-category"]')].map((r) =>
          [...r.querySelectorAll('span:not(.dot)')].map((s) => s.textContent!.replace(/\s+/g, ' ').trim()).join(' '),
        );
      return { fixture, el, text, settle, tap, disabled, rows };
    };
    return { add, settings, categories, id, make };
  }

  it('goes back home', async () => {
    const { make } = await setup();
    const { tap } = make();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    tap('back');
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('opens on the current period and switches periods', async () => {
    const { make } = await setup(25);
    const { text, settle, tap, disabled } = make();
    await settle(() => text('period-title') === '25 Nov – 24 Dec');
    expect(disabled('next-period')).toBe(true);
    tap('prev-period');
    await settle(() => text('period-title') === '25 Oct – 24 Nov');
    expect(disabled('next-period')).toBe(false);
    tap('next-period');
    await settle(() => text('period-title') === '25 Nov – 24 Dec');
  });

  it('titles short-month periods with payday 31', async () => {
    const { make } = await setup(31, '2027-03-10');
    const { text, settle, tap } = make();
    await settle(() => text('period-title') === '28 Feb – 30 Mar');
    tap('prev-period');
    await settle(() => text('period-title') === '31 Jan – 27 Feb');
  });

  it('shows totals, the comparison and the category list largest first', async () => {
    const { add, make } = await setup();
    await add(300_000, 'Food', '2026-12-02');
    await add(100_000, 'Transport', '2026-12-08');
    await add(350_000, 'Food', '2026-11-05');
    await add(999_999, 'Food', '2026-11-20');
    const { text, settle, rows } = make();
    await settle(() => text('stats-spent') === '4 000,00 ₴');
    expect(text('stats-average')).toBe('500,00 ₴');
    expect(text('stats-compare')).toBe('500,00 ₴ more than last period');
    expect(rows()).toEqual(['Food 3 000,00 ₴ 75 %', 'Transport 1 000,00 ₴ 25 %']);
  });

  it('shows a past period in full', async () => {
    const { add, make } = await setup();
    await add(900_000, 'Food', '2026-11-10');
    await add(1_000_000, 'Food', '2026-10-10');
    const { text, settle, tap } = make();
    await settle(() => text('period-title') === '1–31 Dec');
    tap('prev-period');
    await settle(() => text('stats-spent') === '9 000,00 ₴');
    expect(text('period-title')).toBe('1–30 Nov');
    expect(text('stats-average')).toBe('300,00 ₴');
    expect(text('stats-compare')).toBe('1 000,00 ₴ less than last period');
  });

  it('says so for an empty period', async () => {
    const { make } = await setup();
    const { el, text, settle } = make();
    await settle(() => text('stats-spent') === '0,00 ₴');
    expect(text('stats-empty')).toBe('No expenses in this period');
    expect(el.querySelector('[data-testid="stats-donut"]')).toBeNull();
  });

  it('colours bars against the limit and draws the limit line', async () => {
    const { add, settings, make } = await setup();
    await settings.setMonthlyIncome(3_100_000);
    await settings.setDailyShare(40);
    await add(52_000, 'Food', '2026-12-03');
    await add(15_000, 'Food', '2026-12-04');
    const { el, settle } = make();
    const bar = (day: string) => el.querySelector(`[data-testid="stats-bars"] [data-day="${day}"]`);
    await settle(() => bar('2026-12-03')?.getAttribute('data-state') === 'over');
    expect(bar('2026-12-04')!.getAttribute('data-state')).toBe('ok');
    expect(bar('2026-12-09')).toBeNull();
    expect(el.querySelector('[data-testid="limit-line"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="stats-bars"]')!.getAttribute('aria-label')).toMatch(/1 of 8 days over/);
  });

  it('has neutral bars and no limit line without a daily share', async () => {
    const { add, make } = await setup();
    await add(52_000, 'Food', '2026-12-03');
    const { el, settle } = make();
    const bar = () => el.querySelector('[data-testid="stats-bars"] [data-day="2026-12-03"]');
    await settle(() => bar()?.getAttribute('data-state') === 'neutral');
    expect(el.querySelector('[data-testid="limit-line"]')).toBeNull();
  });

  it('changes no stored record', async () => {
    const { add, make } = await setup();
    await add(52_000, 'Food', '2026-12-03');
    const before = JSON.stringify([await db.expenses.toArray(), await db.categories.toArray(), await db.settings.toArray()]);
    const { text, settle, tap } = make();
    await settle(() => text('stats-spent') === '520,00 ₴');
    tap('prev-period');
    await settle(() => text('stats-spent') === '0,00 ₴');
    const after = JSON.stringify([await db.expenses.toArray(), await db.categories.toArray(), await db.settings.toArray()]);
    expect(after).toBe(before);
  });
});
