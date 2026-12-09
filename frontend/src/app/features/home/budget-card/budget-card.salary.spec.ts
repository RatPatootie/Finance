import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CLOCK } from '../../../core/date/clock';
import { CategoryRepository } from '../../../core/db/category.repository';
import { SalaryRepository } from '../../../core/db/salary.repository';
import { SettingsRepository } from '../../../core/db/settings.repository';
import { provideTestDb, until } from '../../../core/db/testing';
import { BudgetCard } from './budget-card';

describe('BudgetCard with confirmed salaries', () => {
  async function setup(today: string, salaries: { date: string; forPayday: string }[]) {
    const now = new Date(`${today}T10:00:00Z`);
    const test = provideTestDb();
    TestBed.configureTestingModule({ providers: [...test.providers, provideRouter([]), { provide: CLOCK, useValue: () => now }] });
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    const settings = TestBed.inject(SettingsRepository);
    await settings.setMonthlyIncome(3_000_000);
    await settings.setDailyShare(40);
    await settings.setPayday(25);
    await settings.setBalance(1_200_000);
    await test.db.settings.update('budget', { confirmedSalaryFrom: '2026-11-01' });
    for (const s of salaries) await TestBed.inject(SalaryRepository).add({ amountKopecks: 3_000_000, ...s });
    const fixture = TestBed.createComponent(BudgetCard);
    const el = fixture.nativeElement as HTMLElement;
    const text = (id: string) => (el.querySelector(`[data-testid="${id}"]`)?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const settle = (predicate: () => boolean) =>
      until(
        () => {
          fixture.detectChanges();
          return predicate();
        },
        (ok) => ok,
      );
    return { el, text, settle };
  }

  it('Payday today: the salary added today starts a 30-day period', async () => {
    const { text, settle } = await setup('2026-11-25', [{ date: '2026-11-25', forPayday: '2026-11-25' }]);
    await settle(() => text('days-to-payday') === '30');
  });

  it('Salary early: 33 days to payday', async () => {
    const { text, settle } = await setup('2026-12-23', [
      { date: '2026-11-25', forPayday: '2026-11-25' },
      { date: '2026-12-23', forPayday: '2026-12-25' },
    ]);
    await settle(() => text('days-to-payday') === '33');
  });

  it('Salary late: says how many days ago the payday was, with the old period still on the bars', async () => {
    const { el, text, settle } = await setup('2026-12-27', [{ date: '2026-11-25', forPayday: '2026-11-25' }]);
    await settle(() => text('payday-ago') === 'Payday was 2 days ago');
    expect(el.querySelector('[data-testid="days-to-payday"]')).toBeNull();
    expect(el.querySelector<HTMLElement>('[data-testid="time-fill"]')!.style.width).toBe('100%');
  });
});
