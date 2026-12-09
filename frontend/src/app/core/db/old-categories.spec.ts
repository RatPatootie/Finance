import { TestBed } from '@angular/core/testing';
import Dexie from 'dexie';
import { categoryBadge } from './category-icons';
import { CategoryRepository } from './category.repository';
import { FINANCE_DB, FinanceDb } from './finance-db';
import { until } from './testing';

describe('categories saved before icons existed', () => {
  const oldCategories = [
    { id: 'c1', name: 'Food', sortOrder: 0, type: 'normal', isHidden: 0, isDeleted: 0, updatedAt: '2026-11-01T00:00:00.000Z' },
    { id: 'c2', name: 'taxi', sortOrder: 1, inDailyBudget: false, isHidden: 0, isDeleted: 0, updatedAt: '2026-11-02T00:00:00.000Z' },
    { id: 'c3', name: 'Vacation', sortOrder: 2, type: 'frozen', isHidden: 0, isDeleted: 0, updatedAt: '2026-11-03T00:00:00.000Z' },
  ];
  const oldExpenses = [
    { id: 'e1', amountKopecks: 8500, categoryId: 'c2', date: '2026-11-20', createdAt: 'x', updatedAt: 'x', isDeleted: 0 },
    { id: 'e2', amountKopecks: 200000, categoryId: 'c3', date: '2026-11-21', createdAt: 'x', updatedAt: 'x', isDeleted: 0 },
  ];

  async function openOld() {
    const name = `old-icons-${Date.now()}-${Math.random()}`;
    const old = new Dexie(name);
    old.version(1).stores({ expenses: 'id, date, updatedAt, [isDeleted+date]', categories: 'id, sortOrder, updatedAt' });
    old.version(2).stores({ settings: 'id' });
    await old.table('categories').bulkAdd(oldCategories);
    await old.table('expenses').bulkAdd(oldExpenses);
    old.close();
    const db = new FinanceDb(name);
    TestBed.configureTestingModule({ providers: [{ provide: FINANCE_DB, useValue: db }] });
    return { db, repo: TestBed.inject(CategoryRepository) };
  }

  it('opens without changing anything and shows letters', async () => {
    const { db, repo } = await openOld();
    await repo.seedDefaultsIfEmpty();
    const listed = await until(
      () => repo.forEntry(),
      (l) => l.length === 3,
    );
    expect(listed.map(categoryBadge)).toEqual(['F', 'T', 'V']);
    expect(await db.categories.orderBy('sortOrder').toArray()).toEqual(oldCategories);
    expect(await db.expenses.toArray()).toEqual(oldExpenses);
    db.close();
  });

  it('editing one adds the icon and keeps type, budget switch, sort order and expenses', async () => {
    const { db, repo } = await openOld();
    await repo.setIcon('c2', '🚕');
    await repo.setIcon('c3', '🌴');
    const taxi = (await db.categories.get('c2'))!;
    expect(taxi).toEqual({ ...oldCategories[1], icon: '🚕', updatedAt: taxi.updatedAt });
    expect(taxi.updatedAt > oldCategories[1].updatedAt).toBe(true);
    expect(await db.categories.get('c3')).toMatchObject({ type: 'frozen', sortOrder: 2, icon: '🌴' });
    expect(await db.categories.get('c1')).toEqual(oldCategories[0]);
    expect(await db.expenses.toArray()).toEqual(oldExpenses);
    db.close();
  });
});

describe('category icons saved by the version with 48 icons', () => {
  const saved = [
    { id: 'k1', name: 'Coffee', sortOrder: 0, icon: '☕', isHidden: 0, isDeleted: 0, updatedAt: '2026-11-01T00:00:00.000Z' },
    { id: 'k2', name: 'Taxi', sortOrder: 1, icon: '🚕', type: 'normal', isHidden: 0, isDeleted: 0, updatedAt: '2026-11-02T00:00:00.000Z' },
    { id: 'k3', name: 'rent', sortOrder: 2, inDailyBudget: false, isHidden: 0, isDeleted: 0, updatedAt: '2026-11-03T00:00:00.000Z' },
    { id: 'k4', name: 'Broken', sortOrder: 3, icon: 'abc', isHidden: 0, isDeleted: 0, updatedAt: '2026-11-04T00:00:00.000Z' },
  ];

  it('keeps every row as stored and shows the icon or the first letter', async () => {
    const name = `old-48-${Date.now()}-${Math.random()}`;
    const old = new Dexie(name);
    old.version(1).stores({ expenses: 'id, date, updatedAt, [isDeleted+date]', categories: 'id, sortOrder, updatedAt' });
    old.version(2).stores({ settings: 'id' });
    await old.table('categories').bulkAdd(saved);
    old.close();
    const db = new FinanceDb(name);
    TestBed.configureTestingModule({ providers: [{ provide: FINANCE_DB, useValue: db }] });
    const repo = TestBed.inject(CategoryRepository);
    await repo.seedDefaultsIfEmpty();
    const listed = await until(
      () => repo.forEntry(),
      (l) => l.length === 4,
    );
    expect(listed.map(categoryBadge)).toEqual(['☕', '🚕', 'R', 'B']);
    expect(await db.categories.orderBy('sortOrder').toArray()).toEqual(saved);
    db.close();
  });
});
