import { inject, InjectionToken } from '@angular/core';
import Dexie, { DexieOptions, EntityTable } from 'dexie';
import { Clock, CLOCK } from '../date/clock';
import { addDays, kyivDateKey } from '../date/kyiv-date';
import { BudgetSettings, Category, Expense, Salary } from './models';

export class FinanceDb extends Dexie {
  expenses!: EntityTable<Expense, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  settings!: EntityTable<BudgetSettings, 'id'>;
  salaries!: EntityTable<Salary, 'id'>;

  constructor(name = 'finance', options?: DexieOptions, clock: Clock = () => new Date()) {
    super(name, options);
    this.version(1).stores({
      expenses: 'id, date, updatedAt, [isDeleted+date]',
      categories: 'id, sortOrder, updatedAt',
    });
    this.version(2).stores({
      settings: 'id',
    });
    // Paydays up to the upgrade day keep their automatic income, so the balance does not jump.
    this.version(3)
      .stores({
        salaries: 'id, forPayday, date, updatedAt',
      })
      .upgrade((tx) =>
        tx
          .table<BudgetSettings, 'id'>('settings')
          .where('id')
          .equals('budget')
          .modify((s) => {
            if (s.confirmedSalaryFrom === undefined) s.confirmedSalaryFrom = addDays(kyivDateKey(clock()), 1);
          }),
      );
  }
}

export const FINANCE_DB = new InjectionToken<FinanceDb>('FINANCE_DB', {
  providedIn: 'root',
  factory: () => new FinanceDb('finance', undefined, inject(CLOCK)),
});
