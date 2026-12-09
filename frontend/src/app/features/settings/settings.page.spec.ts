import { TestBed } from '@angular/core/testing';
import { CategoryRepository } from '../../core/db/category.repository';
import { ExpenseRepository } from '../../core/db/expense.repository';
import { AppLock } from '../../core/security/app-lock';
import { SettingsPage } from './settings.page';
import { settingsHarness } from './settings.testing';

describe('SettingsPage', () => {
  const h = settingsHarness();
  afterEach(() => localStorage.clear());

  const names = (el: HTMLElement) =>
    [...el.querySelectorAll('[data-testid^="section-"] .name')].map((n) => n.textContent!.trim());

  it('lists Budget, Categories, Security and Data with summaries, and no Frozen money without frozen categories', async () => {
    const { el, text, settle } = await h.setup(SettingsPage, async () => {
      await h.settings().setBalance(1_200_000);
      const repo = TestBed.inject(CategoryRepository);
      await repo.seedDefaultsIfEmpty();
      for (const name of ['Coffee', 'Taxi', 'Pets', 'Rent']) await repo.add(name, 'normal');
    });
    await settle(() => text('section-budget') === '12 000,00 ₴' && text('section-categories') === '9');
    expect(names(el)).toEqual(['Budget', 'Categories', 'Security', 'Data']);
    expect(text('section-security')).toBe('Off');
    await settle(() => text('section-data') === 'Protected');
    expect(el.querySelector('[data-testid="section-frozen"]')).toBeNull();
  });

  it('reads "Not set" without a balance and "On" with the lock on', async () => {
    const { text, settle } = await h.setup(SettingsPage, () => TestBed.inject(AppLock).enable('2580'));
    await settle(() => text('section-budget') === 'Not set' && text('section-security') === 'On');
  });

  it('shows Frozen money with the frozen total once a frozen category exists', async () => {
    const { el, text, settle } = await h.setup(SettingsPage, async () => {
      const vacation = await TestBed.inject(CategoryRepository).add('Vacation', 'frozen');
      await TestBed.inject(ExpenseRepository).add({ amountKopecks: 200_000, categoryId: vacation.id, date: '2026-11-24' });
    });
    await settle(() => text('section-frozen') === '2 000,00 ₴');
    expect(names(el)).toEqual(['Budget', 'Categories', 'Frozen money', 'Security', 'Data']);
  });

  it('each section opens its own page', async () => {
    const { tap, settle, el, navigate } = await h.setup(SettingsPage, async () => {
      await TestBed.inject(CategoryRepository).add('Vacation', 'frozen');
    });
    await settle(() => !!el.querySelector('[data-testid="section-frozen"]'));
    for (const id of ['budget', 'categories', 'frozen', 'security', 'data']) {
      tap(`section-${id}`);
      expect(navigate).toHaveBeenLastCalledWith(`/settings/${id}`);
    }
  });

  it('reads "At risk" for Data when the storage is not persistent in a browser tab', async () => {
    h.storage = { manager: { persisted: async () => false } };
    const { text, settle } = await h.setup(SettingsPage);
    await settle(() => text('section-data') === 'At risk');
  });

  it('back returns home', async () => {
    const { tap, navigate } = await h.setup(SettingsPage);
    tap('back');
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
