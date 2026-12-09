import { AmountSheet } from '../amount.sheet';
import { PaydaySheet } from '../payday.sheet';
import { PercentSheet } from '../percent.sheet';
import { settingsHarness } from '../settings.testing';
import { BudgetSettingsPage } from './budget-settings.page';
import { SalaryActionsSheet } from '../../salary/salary-actions.sheet';

describe('BudgetSettingsPage', () => {
  const h = settingsHarness();
  const setup = async (prepare?: () => Promise<void>) => {
    const page = await h.setup(BudgetSettingsPage, prepare);
    await page.settle(() => page.text('row-payday') !== '');
    return page;
  };

  it('shows "Not set", income 0 and payday 1 before set-up', async () => {
    const { text, settle } = await setup();
    await settle(() => text('row-balance') === 'Not set');
    expect(text('row-income')).toBe('0,00 ₴');
    expect(text('row-payday')).toBe('Day 1');
    expect(text('row-share')).toBe('Not set');
  });

  it('back returns to Settings', async () => {
    const { tap, navigate } = await setup();
    tap('back');
    expect(navigate).toHaveBeenCalledWith('/settings');
  });

  it('sets the balance and shows it', async () => {
    const { text, settle, tap } = await setup();
    h.answer(1_200_000);
    tap('row-balance');
    expect(h.open).toHaveBeenCalledWith(AmountSheet, expect.objectContaining({ data: { title: 'Balance now', kopecks: null } }));
    await h.waitStored((s) => s.balanceKopecks === 1_200_000);
    await settle(() => text('row-balance') === '12 000,00 ₴');
  });

  it('opens the income sheet prefilled; cancel keeps the old value', async () => {
    const { tap, text, settle } = await setup(() => h.settings().setMonthlyIncome(3_000_000));
    await settle(() => text('row-income') === '30 000,00 ₴');
    tap('row-income');
    expect(h.open.mock.calls[0][1].data).toEqual({ title: 'Monthly income', kopecks: 3_000_000 });
    await new Promise((r) => setTimeout(r, 30));
    expect((await h.db.settings.get('budget'))!.monthlyIncomeKopecks).toBe(3_000_000);
  });

  it('saves 0 as the income', async () => {
    const { tap } = await setup(() => h.settings().setMonthlyIncome(3_000_000));
    h.answer(0);
    tap('row-income');
    await h.waitStored((s) => s.monthlyIncomeKopecks === 0);
  });

  it('picks payday 25', async () => {
    const { text, settle, tap } = await setup();
    h.answer(25);
    tap('row-payday');
    expect(h.open).toHaveBeenCalledWith(PaydaySheet, expect.objectContaining({ data: expect.objectContaining({ day: 1, title: 'Payday' }) }));
    await h.waitStored((s) => s.payday === 25);
    await settle(() => text('row-payday') === 'Day 25');
  });

  it('has no separate budget reset day row: the carry-over restarts on payday', async () => {
    const { el } = await setup();
    expect(el.querySelector('[data-testid="row-reset-day"]')).toBeNull();
  });

  it('saves 40 % from the percent sheet', async () => {
    const { text, settle, tap } = await setup();
    h.answer(40);
    tap('row-share');
    expect(h.open).toHaveBeenCalledWith(PercentSheet, expect.objectContaining({ data: { title: 'Daily share of income', percent: null } }));
    await h.waitStored((s) => s.dailySharePercent === 40);
    await settle(() => text('row-share') === '40 %');
  });

  it('cancelling the share sheet saves nothing', async () => {
    const { tap } = await setup(() => h.settings().setDailyShare(25));
    tap('row-share');
    await new Promise((r) => setTimeout(r, 30));
    expect((await h.db.settings.get('budget'))!.dailySharePercent).toBe(25);
  });

  describe('salary', () => {
    const prepare = async () => {
      await h.settings().setMonthlyIncome(3_000_000);
      await h.settings().setPayday(25);
    };

    it('shows the salary rows once confirming has started', async () => {
      const { text, settle } = await setup(prepare);
      await settle(() => text('row-salary-early') === 'Payday 25 Nov');
      expect(text('row-salary-last')).toBe('None yet');
      expect(text('row-salary-reminder')).toBe('Every day');
    });

    it('explains that the carry-over restarts on the day the salary is added', async () => {
      const { tap } = await setup(prepare);
      tap('row-payday');
      expect(h.open.mock.calls[0][1].data.hint).toContain('When you add the salary, early or late');
    });

    it('switches the reminder between Every day and Once', async () => {
      const { text, settle, tap } = await setup(prepare);
      await settle(() => text('row-salary-reminder') === 'Every day');
      tap('row-salary-reminder');
      await h.waitStored((s) => s.salaryRemindDaily === false);
      await settle(() => text('row-salary-reminder') === 'Once');
    });

    it('adds a salary early with the income pre-filled, then shows it as added', async () => {
      const { text, settle, tap } = await setup(prepare);
      await settle(() => text('row-salary-early') === 'Payday 25 Nov');
      h.answer(3_000_000);
      tap('row-salary-early');
      await settle(() => text('row-salary-early') === 'Added on 24 Nov');
      expect(h.open.mock.calls[0][1].data).toMatchObject({ title: 'Salary', kopecks: 3_000_000 });
      expect(await h.db.salaries.toArray()).toMatchObject([{ date: '2026-11-24', forPayday: '2026-11-25', amountKopecks: 3_000_000 }]);
      await settle(() => text('row-salary-last') === '30 000,00 ₴ · 24 Nov');
    });

    it('removes the last salary, and the early row offers to add it again', async () => {
      const { text, settle, tap } = await setup(prepare);
      await settle(() => text('row-salary-early') === 'Payday 25 Nov');
      h.answer(3_000_000);
      tap('row-salary-early');
      await settle(() => text('row-salary-last') !== 'None yet');
      h.answer('remove');
      tap('row-salary-last');
      await settle(() => text('row-salary-last') === 'None yet');
      expect(h.open.mock.calls.at(-1)![0]).toBe(SalaryActionsSheet);
      expect((await h.db.salaries.toArray())[0].isDeleted).toBe(1);
      await settle(() => text('row-salary-early') === 'Payday 25 Nov');
    });
  });
});
