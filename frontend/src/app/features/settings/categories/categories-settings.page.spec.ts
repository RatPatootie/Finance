import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { until } from '../../../core/db/testing';
import { settingsHarness } from '../settings.testing';
import { CategoriesSettingsPage } from './categories-settings.page';
import { CategorySheet } from './category.sheet';
import { RemoveCategorySheet } from './remove-category.sheet';

describe('CategoriesSettingsPage', () => {
  const h = settingsHarness();
  const seed = () => TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
  const rows = (el: HTMLElement) =>
    [...el.querySelectorAll('[data-testid="category-row"]')].map((r) =>
      ['.badge', '.name', '.tag'].map((s) => r.querySelector(s)!.textContent!.trim()).join(' '),
    );

  it('lists the categories in order with their icon or letter and type', async () => {
    const { el, settle } = await h.setup(CategoriesSettingsPage, async () => {
      await seed();
      await TestBed.inject(CategoryRepository).add('Vacation', 'frozen');
      await h.db.categories.add({ id: 'old', name: 'taxi', sortOrder: 9, isHidden: 0, isDeleted: 0, updatedAt: 'x' });
    });
    await settle(() => rows(el).length === 7);
    expect(rows(el)).toEqual([
      '🍔 Food Normal',
      '🚌 Transport Normal',
      '💊 Health Normal',
      '🛍️ Shopping Normal',
      '🎉 Fun Normal',
      'V Vacation Frozen',
      'T taxi Normal',
    ]);
  });

  it('Add category opens the category sheet', async () => {
    const { tap } = await h.setup(CategoriesSettingsPage);
    h.answer('added');
    tap('add-category');
    expect(h.open).toHaveBeenCalledWith(CategorySheet, expect.objectContaining({ data: {} }));
  });

  it('Remove from the edit sheet opens the remove dialog with the record count', async () => {
    const { el, settle } = await h.setup(CategoriesSettingsPage, seed);
    await settle(() => rows(el).length === 5);
    const fun = TestBed.inject(CategoryRepository).listed().find((c) => c.name === 'Fun')!;
    const expenses = TestBed.inject(ExpenseRepository);
    for (let i = 0; i < 2; i++) await expenses.add({ amountKopecks: 100, categoryId: fun.id, date: '2026-11-24' });
    h.open.mockReturnValueOnce({ afterDismissed: () => of('remove') });
    h.open.mockReturnValueOnce({ afterDismissed: () => of(undefined) });
    [...el.querySelectorAll<HTMLButtonElement>('[data-testid="category-row"]')][4].click();
    await until(
      () => h.open.mock.calls.length,
      (n) => n === 2,
    );
    expect(h.open.mock.calls[0][0]).toBe(CategorySheet);
    expect(h.open.mock.calls[1][0]).toBe(RemoveCategorySheet);
    expect(h.open.mock.calls[1][1].data).toEqual({ category: expect.objectContaining({ name: 'Fun' }), count: 2 });
  });

  it('back returns to Settings', async () => {
    const { tap, navigate } = await h.setup(CategoriesSettingsPage);
    tap('back');
    expect(navigate).toHaveBeenCalledWith('/settings');
  });
});
