import { BudgetSettings, Category, DEFAULT_SETTINGS, Expense, Salary } from '../db/models';
import { BackupData, buildBackup, parseBackup, planMerge } from './backup';
import fixture from './fixtures/backup-v1.json';

function expense(id: string, updatedAt = '2026-12-01T10:00:00.000Z', extra: Partial<Expense> = {}): Expense {
  return { id, amountKopecks: 1000, categoryId: 'c1', date: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', updatedAt, isDeleted: 0, ...extra };
}
const category: Category = { id: 'c1', name: 'Food', sortOrder: 0, isHidden: 0, updatedAt: '2026-11-01T00:00:00.000Z', isDeleted: 0 };
const settings: BudgetSettings = { ...DEFAULT_SETTINGS, balanceKopecks: 100, updatedAt: '2026-11-01T00:00:00.000Z' };
const salary: Salary = { id: 's1', amountKopecks: 100, date: '2026-11-25', forPayday: '2026-11-25', createdAt: '2026-11-25T08:00:00.000Z', updatedAt: '2026-11-25T08:00:00.000Z', isDeleted: 0 };

function data(partial: Partial<BackupData> = {}): BackupData {
  return { expenses: [], categories: [], settings: [], salaries: [], ...partial };
}

function text(value: unknown): string {
  return JSON.stringify(value);
}

describe('buildBackup', () => {
  it('keeps every record as stored, deleted ones and unknown fields included', () => {
    const odd = { ...expense('e1', undefined, { isDeleted: 1 }), future: 'x' } as Expense;
    const b = buildBackup(data({ expenses: [odd], categories: [category], settings: [settings], salaries: [salary] }), new Date('2026-12-09T18:00:00Z'));
    expect(b).toEqual({
      format: 'finance-backup',
      version: 1,
      createdAt: '2026-12-09T18:00:00.000Z',
      appVersion: 'web',
      data: { expenses: [odd], categories: [category], settings: [settings], salaries: [salary] },
    });
    const back = parseBackup(text(b));
    expect(back.ok && back.value.data.expenses[0]).toEqual(odd);
  });
});

describe('parseBackup', () => {
  const valid = () => structuredClone(buildBackup(data({ expenses: [expense('e1')], categories: [category], settings: [settings] }), new Date()));
  const damaged = (change: (b: ReturnType<typeof valid>) => void) => {
    const b = valid();
    change(b);
    return parseBackup(text(b));
  };

  it('accepts a valid file', () => {
    expect(parseBackup(text(valid())).ok).toBe(true);
  });

  it('rejects text that is not JSON, and JSON of another app', () => {
    expect(parseBackup('\u0089PNG...')).toEqual({ ok: false, error: 'not-backup' });
    expect(parseBackup(text({ items: [] }))).toEqual({ ok: false, error: 'not-backup' });
    expect(parseBackup('null')).toEqual({ ok: false, error: 'not-backup' });
  });

  it('asks for an update on a newer version', () => {
    expect(damaged((b) => (b.version = 2))).toEqual({ ok: false, error: 'newer-version' });
  });

  it('rejects broken records', () => {
    expect(damaged((b) => (b.data.expenses[0].amountKopecks = -500))).toEqual({ ok: false, error: 'damaged' });
    expect(damaged((b) => (b.data.expenses[0].amountKopecks = 10.5))).toEqual({ ok: false, error: 'damaged' });
    expect(damaged((b) => (b.data.expenses[0].date = '2026-13-45'))).toEqual({ ok: false, error: 'damaged' });
    expect(damaged((b) => delete (b.data.expenses[0] as Partial<Expense>).id)).toEqual({ ok: false, error: 'damaged' });
    expect(damaged((b) => (b.data.categories[0].name = 'x'.repeat(25)))).toEqual({ ok: false, error: 'damaged' });
    expect(damaged((b) => (b.data.settings[0].payday = 0))).toEqual({ ok: false, error: 'damaged' });
    expect(damaged((b) => ((b.data as Partial<BackupData>).expenses = undefined))).toEqual({ ok: false, error: 'damaged' });
  });

  it('reads a file without salaries as having none', () => {
    const b = valid() as unknown as { data: Partial<BackupData> };
    delete b.data.salaries;
    const r = parseBackup(text(b));
    expect(r.ok && r.value.data.salaries).toEqual([]);
  });
});

describe('planMerge', () => {
  const monday = '2026-12-07T10:00:00.000Z';
  const tuesday = '2026-12-08T10:00:00.000Z';

  it('counts new, newer and older-or-equal records', () => {
    const local = data({ expenses: [expense('A', monday), expense('B', monday), expense('E', tuesday)] });
    const incoming = data({ expenses: [expense('A', tuesday), expense('B', monday), expense('C'), expense('E', monday)] });
    const plan = planMerge(local, incoming);
    expect([plan.added, plan.updated, plan.skipped]).toEqual([1, 1, 2]);
    expect(plan.writes.expenses.map((e) => e.id)).toEqual(['A', 'C']);
  });

  it('brings a deletion that is newer in the file', () => {
    const plan = planMerge(data({ expenses: [expense('A', monday)] }), data({ expenses: [expense('A', tuesday, { isDeleted: 1 })] }));
    expect(plan.writes.expenses[0].isDeleted).toBe(1);
  });

  it('compares times as dates, not as text', () => {
    const plan = planMerge(data({ expenses: [expense('A', '2026-12-08T10:00:00Z')] }), data({ expenses: [expense('A', '2026-12-08T10:00:00.000Z')] }));
    expect(plan.updated).toBe(0);
  });

  it('never writes records that exist only on the device', () => {
    const plan = planMerge(data({ expenses: [expense('D')] }), data());
    expect(plan.writes.expenses).toEqual([]);
  });

  it('merges the settings row, categories and salaries the same way', () => {
    const newer = { ...settings, payday: 25, updatedAt: '2026-12-01T00:00:00.000Z' };
    const plan = planMerge(data({ settings: [settings], categories: [category] }), data({ settings: [newer], categories: [category], salaries: [salary] }));
    expect(plan.writes.settings).toEqual([newer]);
    expect(plan.writes.categories).toEqual([]);
    expect(plan.writes.salaries).toEqual([salary]);
    expect([plan.added, plan.updated, plan.skipped]).toEqual([1, 1, 1]);
  });

  it('a second restore of the same file changes nothing', () => {
    const incoming = data({ expenses: [expense('A'), expense('C')], settings: [settings] });
    const first = planMerge(data(), incoming);
    const after = data({ expenses: first.writes.expenses, settings: first.writes.settings });
    const second = planMerge(after, incoming);
    expect([second.added, second.updated, second.skipped]).toEqual([0, 0, 3]);
  });
});

describe('format version 1 fixture', () => {
  it('still parses and plans onto an empty device', () => {
    const r = parseBackup(JSON.stringify(fixture));
    if (!r.ok) throw new Error(r.error);
    const plan = planMerge(data(), r.value.data);
    expect([plan.added, plan.updated, plan.skipped]).toEqual([7, 0, 0]);
    expect(plan.writes.expenses.find((e) => e.id === 'e3')?.kind).toBe('return');
  });
});
