import { TestBed } from '@angular/core/testing';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { until } from '../../../core/db/testing';
import { AmountSheet } from '../amount.sheet';
import { settingsHarness } from '../settings.testing';
import { FrozenSettingsPage } from './frozen-settings.page';

describe('FrozenSettingsPage', () => {
  const h = settingsHarness();

  it('lists frozen categories with totals; Return takes up to the total and records a return', async () => {
    let vacationId = '';
    const { el, settle } = await h.setup(FrozenSettingsPage, async () => {
      await h.settings().setBalance(1_200_000);
      const categories = TestBed.inject(CategoryRepository);
      await categories.seedDefaultsIfEmpty();
      vacationId = (await categories.add('Vacation', 'frozen')).id;
      await TestBed.inject(ExpenseRepository).add({ amountKopecks: 200_000, categoryId: vacationId, date: '2026-11-24' });
    });
    const row = () => el.querySelector<HTMLButtonElement>('[data-testid="frozen-row"]');
    const rowText = () => row()!.textContent!.replace(/[  ]/g, ' ');
    await settle(() => !!row() && rowText().includes('2 000,00 ₴'));
    h.answer(50_000);
    row()!.click();
    expect(h.open).toHaveBeenCalledWith(AmountSheet, expect.objectContaining({ data: expect.objectContaining({ max: 200_000 }) }));
    await until(
      async () => (await h.db.expenses.toArray()).length,
      () => true,
    );
    await settle(() => rowText().includes('1 500,00 ₴'));
    const ret = (await h.db.expenses.toArray()).find((e) => e.kind === 'return')!;
    expect(ret).toMatchObject({ amountKopecks: 50_000, categoryId: vacationId, date: '2026-11-24' });
  });

  it('has no Show frozen switch and goes back to Settings', async () => {
    const { el, tap, navigate } = await h.setup(FrozenSettingsPage);
    expect(el.querySelector('[data-testid="toggle-show-frozen"]')).toBeNull();
    tap('back');
    expect(navigate).toHaveBeenCalledWith('/settings');
  });
});
