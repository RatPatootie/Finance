import { inject, Injectable, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { liveQuery } from 'dexie';
import { from } from 'rxjs';
import { CLOCK } from '../date/clock';
import { DateKey } from '../date/kyiv-date';
import { FINANCE_DB } from './finance-db';
import { nextTimestamp, Salary } from './models';

export interface NewSalary {
  amountKopecks: number;
  date: DateKey;
  forPayday: DateKey;
}

@Injectable({ providedIn: 'root' })
export class SalaryRepository {
  private readonly db = inject(FINANCE_DB);
  private readonly clock = inject(CLOCK);

  readonly salaries: Signal<Salary[] | undefined> = toSignal(
    from(liveQuery(() => this.db.salaries.filter((s) => !s.isDeleted).toArray())),
  );

  async add(input: NewSalary): Promise<Salary> {
    assertAmount(input.amountKopecks);
    const now = this.clock().toISOString();
    const salary: Salary = { id: crypto.randomUUID(), ...input, createdAt: now, updatedAt: now, isDeleted: 0 };
    await this.db.salaries.add(salary);
    return salary;
  }

  updateAmount(id: string, amountKopecks: number): Promise<void> {
    assertAmount(amountKopecks);
    return this.patch(id, { amountKopecks });
  }

  remove(id: string): Promise<void> {
    return this.patch(id, { isDeleted: 1 });
  }

  private async patch(id: string, changes: Partial<Salary>): Promise<void> {
    await this.db.transaction('rw', this.db.salaries, async () => {
      const current = await this.db.salaries.get(id);
      if (!current) throw new Error(`Salary ${id} not found`);
      await this.db.salaries.put({
        ...current,
        ...changes,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: nextTimestamp(this.clock(), current.updatedAt),
      });
    });
  }
}

function assertAmount(kopecks: number): void {
  if (!Number.isInteger(kopecks) || kopecks <= 0) {
    throw new Error('Amount must be a positive whole number of kopecks');
  }
}
