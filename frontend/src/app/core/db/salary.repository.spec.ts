import { TestBed } from '@angular/core/testing';
import { CLOCK } from '../date/clock';
import { FinanceDb } from './finance-db';
import { SalaryRepository } from './salary.repository';
import { provideTestDb, until } from './testing';

describe('SalaryRepository', () => {
  let now: Date;
  let db: FinanceDb;

  function setup() {
    now = new Date('2026-12-25T07:00:00Z');
    const test = provideTestDb();
    db = test.db;
    TestBed.configureTestingModule({ providers: [...test.providers, { provide: CLOCK, useValue: () => now }] });
    return TestBed.inject(SalaryRepository);
  }

  it('adds a salary with sync fields', async () => {
    const repo = setup();
    const s = await repo.add({ amountKopecks: 3_000_000, date: '2026-12-25', forPayday: '2026-12-25' });
    expect(await db.salaries.get(s.id)).toEqual({
      id: s.id,
      amountKopecks: 3_000_000,
      date: '2026-12-25',
      forPayday: '2026-12-25',
      createdAt: '2026-12-25T07:00:00.000Z',
      updatedAt: '2026-12-25T07:00:00.000Z',
      isDeleted: 0,
    });
  });

  it('rejects zero, negative and fractional amounts', async () => {
    const repo = setup();
    for (const amountKopecks of [0, -1, 1.5]) {
      await expect(repo.add({ amountKopecks, date: '2026-12-25', forPayday: '2026-12-25' })).rejects.toThrow();
    }
  });

  it('changes the amount and bumps updated-at', async () => {
    const repo = setup();
    const s = await repo.add({ amountKopecks: 3_000_000, date: '2026-12-25', forPayday: '2026-12-25' });
    await repo.updateAmount(s.id, 2_950_000);
    const stored = await db.salaries.get(s.id);
    expect(stored?.amountKopecks).toBe(2_950_000);
    expect(stored!.updatedAt > s.updatedAt).toBe(true);
    expect(stored?.createdAt).toBe(s.createdAt);
  });

  it('removes by soft delete and lists only live salaries', async () => {
    const repo = setup();
    const a = await repo.add({ amountKopecks: 100, date: '2026-12-25', forPayday: '2026-12-25' });
    await repo.add({ amountKopecks: 200, date: '2027-01-25', forPayday: '2027-01-25' });
    await repo.remove(a.id);
    expect((await db.salaries.get(a.id))?.isDeleted).toBe(1);
    const list = await until(
      () => repo.salaries(),
      (v) => v?.length === 1,
    );
    expect(list?.[0].amountKopecks).toBe(200);
  });
});
