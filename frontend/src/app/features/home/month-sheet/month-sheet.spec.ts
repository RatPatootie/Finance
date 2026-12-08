import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { CLOCK } from '../../../core/date/clock';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { SettingsRepository } from '../../../core/db/settings.repository';
import { provideTestDb, until } from '../../../core/db/testing';
import { drag } from '../../../core/ui/gestures.testing';
import { WeekStrip } from '../week-strip/week-strip';
import { MonthSheet } from './month-sheet';

describe('MonthSheet', () => {
  let dismiss: ReturnType<typeof vi.fn>;

  async function setup(chosen = '2026-12-08') {
    const now = new Date('2026-12-08T10:00:00Z');
    const test = provideTestDb();
    dismiss = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        ...test.providers,
        { provide: CLOCK, useValue: () => now },
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: { chosen } },
        { provide: MatBottomSheetRef, useValue: { dismiss } },
      ],
    });
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    const food = (await test.db.categories.toArray()).find((c) => c.name === 'Food')!.id;
    const repo = TestBed.inject(ExpenseRepository);
    const add = (amountKopecks: number, date: string) => repo.add({ amountKopecks, categoryId: food, date });
    const settings = TestBed.inject(SettingsRepository);

    const fixture = TestBed.createComponent(MonthSheet);
    const el = fixture.nativeElement as HTMLElement;
    const settle = (predicate: () => boolean) =>
      until(
        () => {
          fixture.detectChanges();
          return predicate();
        },
        (ok) => ok,
      );
    const title = () => el.querySelector('[data-testid="month-title"]')!.textContent!.trim();
    const day = (key: string) => el.querySelector<HTMLButtonElement>(`[data-day="${key}"]`);
    const tap = (id: string) => el.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!.click();
    const nextDisabled = () => el.querySelector<HTMLButtonElement>('[data-testid="next-month"]')!.disabled;
    return { fixture, el, settle, title, day, tap, nextDisabled, add, settings };
  }

  it('shows the chosen day’s month from Monday, with today ringed and chosen', async () => {
    const { el, settle, title, day } = await setup();
    await settle(() => !!day('2026-12-08'));
    expect(title()).toBe('December 2026');
    const grid = el.querySelector('.grid')!;
    const days = [...grid.querySelectorAll('[data-testid="month-day"]')].map((d) => d.textContent!.trim());
    expect(days).toEqual(Array.from({ length: 31 }, (_, i) => String(i + 1)));
    expect(grid.firstElementChild!.tagName).toBe('SPAN');
    expect(grid.querySelectorAll(':scope > span')).toHaveLength(1);
    expect(day('2026-12-08')!.classList).toContain('today');
    expect(day('2026-12-08')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens on the month of a chosen day in another month', async () => {
    const { settle, title } = await setup('2026-11-22');
    await settle(() => title() === 'November 2026');
  });

  it('colours days as the week strip does', async () => {
    const { settle, day, add, settings, fixture } = await setup();
    await settings.setMonthlyIncome(3_100_000);
    await settings.setDailyShare(40);
    await add(52_000, '2026-12-03');
    await settle(() => day('2026-12-03')?.getAttribute('data-state') === 'over');
    expect(day('2026-12-04')!.getAttribute('data-state')).toBe('ok');

    const strip = TestBed.createComponent(WeekStrip);
    strip.componentRef.setInput('selected', '2026-12-03');
    const stripState = (key: string) => (strip.nativeElement as HTMLElement).querySelector(`[data-day="${key}"]`)?.getAttribute('data-state');
    await until(
      () => {
        strip.detectChanges();
        return stripState('2026-12-03');
      },
      (s) => s === 'over',
    );
    for (const key of ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06']) {
      expect(stripState(key)).toBe(day(key)!.getAttribute('data-state'));
    }
    fixture.destroy();
  });

  it('goes to the previous month by arrow or swipe, never past the current month', async () => {
    const { el, settle, title, tap, nextDisabled } = await setup();
    await settle(() => title() === 'December 2026');
    expect(nextDisabled()).toBe(true);
    drag(el.querySelector('[data-testid="month-swipe"]')!, -80);
    await settle(() => true);
    expect(title()).toBe('December 2026');
    tap('prev-month');
    await settle(() => title() === 'November 2026');
    expect(nextDisabled()).toBe(false);
    drag(el.querySelector('[data-testid="month-swipe"]')!, 80);
    await settle(() => title() === 'October 2026');
    tap('next-month');
    await settle(() => title() === 'November 2026');
  });

  it('a tap on a past day closes the sheet with it', async () => {
    const { settle, title, tap, day } = await setup();
    tap('prev-month');
    await settle(() => title() === 'November 2026' && !!day('2026-11-12'));
    day('2026-11-12')!.click();
    expect(dismiss).toHaveBeenCalledWith('2026-11-12');
  });

  it('dims future days and ignores a tap on them', async () => {
    const { settle, day } = await setup();
    await settle(() => !!day('2026-12-20'));
    expect(day('2026-12-20')!.classList).toContain('future');
    expect(day('2026-12-20')!.getAttribute('aria-disabled')).toBe('true');
    day('2026-12-20')!.click();
    expect(dismiss).not.toHaveBeenCalled();
  });
});
