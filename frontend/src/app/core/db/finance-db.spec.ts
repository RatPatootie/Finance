import Dexie from 'dexie';
import { FinanceDb } from './finance-db';
import { provideTestDb } from './testing';

describe('FinanceDb', () => {
  it('opens version 3 with the expenses, categories, settings and salaries tables', async () => {
    const { db } = provideTestDb();
    await db.open();
    expect(db.verno).toBe(3);
    expect(db.tables.map((t) => t.name).sort()).toEqual(['categories', 'expenses', 'salaries', 'settings']);
    expect(db.expenses.schema.indexes.map((i) => i.name)).toEqual(
      expect.arrayContaining(['date', 'updatedAt', '[isDeleted+date]']),
    );
    db.close();
  });

  it('upgrades a version-1 database and keeps its expenses and categories', async () => {
    const name = `upgrade-${Date.now()}`;
    // Build the database exactly as the previous app version did.
    const old = new Dexie(name);
    old.version(1).stores({
      expenses: 'id, date, updatedAt, [isDeleted+date]',
      categories: 'id, sortOrder, updatedAt',
    });
    await old.table('categories').add({ id: 'c1', name: 'Food', sortOrder: 0, isHidden: 0, isDeleted: 0, updatedAt: 'x' });
    await old.table('expenses').add({
      id: 'e1',
      amountKopecks: 258800,
      categoryId: 'c1',
      date: '2026-11-22',
      createdAt: 'x',
      updatedAt: 'x',
      isDeleted: 0,
    });
    old.close();

    const db = new FinanceDb(name);
    await db.open();
    expect(db.verno).toBe(3);
    expect(await db.expenses.get('e1')).toMatchObject({ amountKopecks: 258800 });
    expect(await db.categories.get('c1')).toMatchObject({ name: 'Food' });
    expect(await db.settings.count()).toBe(0);
    db.close();
  });

  function oldVersion2(name: string): Dexie {
    const old = new Dexie(name);
    old.version(1).stores({
      expenses: 'id, date, updatedAt, [isDeleted+date]',
      categories: 'id, sortOrder, updatedAt',
    });
    old.version(2).stores({ settings: 'id' });
    return old;
  }

  it('upgrades a version-2 database: rows unchanged, salaries confirmed from the day after the upgrade', async () => {
    const name = `upgrade2-${Date.now()}`;
    const old = oldVersion2(name);
    const settings = {
      id: 'budget',
      balanceKopecks: 1_000_000,
      balanceSetAt: '2026-11-20T08:00:00.000Z',
      balanceDate: '2026-11-20',
      monthlyIncomeKopecks: 3_000_000,
      payday: 25,
      showFrozen: true,
      dailySharePercent: 40,
      budgetResetDay: 1,
      updatedAt: '2026-11-20T08:00:00.000Z',
    };
    const expense = {
      id: 'e1',
      amountKopecks: 12_345,
      categoryId: 'c1',
      date: '2026-11-21',
      createdAt: '2026-11-21T08:00:00.000Z',
      updatedAt: '2026-11-21T08:00:00.000Z',
      isDeleted: 1,
    };
    const category = { id: 'c1', name: 'Food', sortOrder: 0, type: 'normal', icon: '🍔', isHidden: 0, isDeleted: 0, updatedAt: 'x' };
    await old.table('settings').add(settings);
    await old.table('expenses').add(expense);
    await old.table('categories').add(category);
    old.close();

    // 23:30 Kyiv on 25 Dec, so "tomorrow" is 26 Dec in Kyiv.
    const db = new FinanceDb(name, undefined, () => new Date('2026-12-25T21:30:00Z'));
    await db.open();
    expect(db.verno).toBe(3);
    expect(await db.settings.get('budget')).toEqual({ ...settings, confirmedSalaryFrom: '2026-12-26' });
    expect(await db.expenses.get('e1')).toEqual(expense);
    expect(await db.categories.get('c1')).toEqual(category);
    expect(await db.salaries.count()).toBe(0);
    db.close();
  });

  it('upgrades a version-2 database with no settings row without creating one', async () => {
    const name = `upgrade2-empty-${Date.now()}`;
    oldVersion2(name).close();
    const db = new FinanceDb(name);
    await db.open();
    expect(await db.settings.count()).toBe(0);
    db.close();
  });
});
