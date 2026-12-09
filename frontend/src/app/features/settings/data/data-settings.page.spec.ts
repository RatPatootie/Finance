import { TestBed } from '@angular/core/testing';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { settingsHarness } from '../settings.testing';
import { DataSettingsPage } from './data-settings.page';

describe('DataSettingsPage', () => {
  const h = settingsHarness();
  const seed = () => TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();

  it('Protected from the Home Screen, even when not persistent', async () => {
    h.storage = { manager: { persisted: async () => false }, matchMedia: () => ({ matches: true }) };
    const { text, settle } = await h.setup(DataSettingsPage, seed);
    await settle(() => text('row-protection') === 'Protected');
    expect(text('row-standalone')).toBe('Yes');
  });

  it('At risk in the browser, with a hint to add it to the Home Screen and keep a backup', async () => {
    h.storage = { manager: { persisted: async () => false }, matchMedia: () => ({ matches: false }) };
    const { el, text, settle } = await h.setup(DataSettingsPage, seed);
    await settle(() => text('row-protection') === 'At risk');
    expect(text('row-standalone')).toBe('No');
    const hint = el.querySelector('[data-testid="storage-hint"]')!.textContent!;
    expect(hint).toContain('Add to Home Screen');
    expect(hint).toContain('backup');
  });

  it('shows counts without deleted expenses, and the usage', async () => {
    h.storage = { manager: { persisted: async () => true, estimate: async () => ({ usage: 1_200_000 }) } };
    const { text, settle } = await h.setup(DataSettingsPage, async () => {
      await seed();
      const cats = TestBed.inject(CategoryRepository);
      for (const name of ['Coffee', 'Taxi', 'Pets', 'Rent']) await cats.add(name, 'normal');
      const all = await h.db.categories.toArray();
      const repo = TestBed.inject(ExpenseRepository);
      for (let i = 0; i < 250; i++) {
        const e = await repo.add({ amountKopecks: 100 + i, categoryId: all[i % all.length].id, date: '2026-11-24' });
        if (i < 3) await repo.softDelete(e.id);
      }
    });
    await settle(() => text('row-expenses') === '247' && text('row-used') === '1.2 MB');
    expect(text('row-categories')).toBe('9');
    expect(text('row-protection')).toBe('Protected');
  });

  it('reads "Unknown" when the browser gives no estimate', async () => {
    h.storage = { manager: { persisted: async () => true } };
    const { text, settle } = await h.setup(DataSettingsPage, seed);
    await settle(() => text('row-used') === 'Unknown' && text('row-expenses') === '0');
  });

  it('shows 0 expenses and the default categories in an empty app', async () => {
    const { text, settle } = await h.setup(DataSettingsPage, seed);
    const defaults = await h.db.categories.count();
    expect(defaults).toBeGreaterThan(0);
    await settle(() => text('row-expenses') === '0' && text('row-categories') === String(defaults));
  });

  it('back returns to Settings', async () => {
    const { tap, navigate } = await h.setup(DataSettingsPage);
    tap('back');
    expect(navigate).toHaveBeenCalledWith('/settings');
  });
});
