import { DateKey } from '../date/kyiv-date';
import { Category, Expense } from '../db/models';
import { buildExport, exportFileName, exportPeriods } from './export-rows';

let seq = 0;
function rec(categoryId: string, amountKopecks: number, date: DateKey, extra: Partial<Expense> = {}): Expense {
  const at = `${date}T09:00:${String(seq++ % 60).padStart(2, '0')}.000Z`;
  return { id: `e${seq}`, amountKopecks, categoryId, date, createdAt: at, updatedAt: at, isDeleted: 0, ...extra };
}
function cat(id: string, name: string, extra: Partial<Category> = {}): Category {
  return { id, name, sortOrder: 0, isHidden: 0, updatedAt: '2026-11-01T00:00:00.000Z', isDeleted: 0, ...extra };
}

const food = cat('food', 'Food');
const fun = cat('fun', 'Fun');
const rent = cat('rent', 'Rent', { inDailyBudget: false });
const vacation = cat('vac', 'Vacation', { type: 'frozen' });
const categories = [food, fun, rent, vacation];
const settings = { monthlyIncomeKopecks: 3_000_000, dailySharePercent: 40 };
const dec = { from: '2026-12-01', to: '2026-12-31' };

describe('buildExport', () => {
  it('lists records sorted by date, leaving deleted ones out', () => {
    const data = buildExport(
      [rec('rent', 800_000, '2026-12-02'), rec('food', 8550, '2026-12-01'), rec('fun', 1000, '2026-12-01', { isDeleted: 1 })],
      categories,
      settings,
      dec,
    );
    expect(data.expenses).toEqual([
      { date: '2026-12-01', category: 'Food', amount: 8550, type: 'Expense', inBudget: true },
      { date: '2026-12-02', category: 'Rent', amount: 800_000, type: 'Expense', inBudget: false },
    ]);
  });

  it('marks Frozen and Return, and lists the frozen category apart from spending', () => {
    const data = buildExport([rec('vac', 100_000, '2026-12-03'), rec('vac', 20_000, '2026-12-04', { kind: 'return' })], categories, settings, dec);
    expect(data.expenses.map((e) => [e.type, e.amount, e.inBudget])).toEqual([
      ['Frozen', 100_000, false],
      ['Return', 20_000, false],
    ]);
    expect(data.frozen).toEqual([{ name: 'Vacation', amount: 80_000, share: null }]);
    expect(data.spending).toEqual([]);
    expect(data.days.every((d) => d.allSpent === 0 && d.budgetSpent === 0)).toBe(true);
  });

  it('gives shares by category, largest first, adding up to 100%', () => {
    const data = buildExport([rec('fun', 10_000, '2026-12-05'), rec('food', 30_000, '2026-12-05')], categories, settings, dec);
    expect(data.spending).toEqual([
      { name: 'Food', amount: 30_000, share: 0.75 },
      { name: 'Fun', amount: 10_000, share: 0.25 },
    ]);
    expect(data.spendingTotal).toBe(40_000);
    const thirds = buildExport([rec('food', 100, '2026-12-05'), rec('fun', 100, '2026-12-05'), rec('rent', 100, '2026-12-05')], categories, settings, dec);
    expect(thirds.spending.reduce((a, r) => a + r.share!, 0)).toBeCloseTo(1);
  });

  it('has one By day row per day, empty days included, with budget and all spending', () => {
    const range = { from: '2026-11-25', to: '2026-12-24' };
    const data = buildExport([rec('food', 5000, '2026-11-26'), rec('rent', 800_000, '2026-11-26')], categories, { monthlyIncomeKopecks: 1_200_000, dailySharePercent: 100 }, range);
    expect(data.days).toHaveLength(30);
    expect(data.days[0]).toEqual({ date: '2026-11-25', budgetSpent: 0, allSpent: 0, limit: 40_000 });
    expect(data.days[1]).toMatchObject({ date: '2026-11-26', budgetSpent: 5000, allSpent: 805_000 });
  });

  it('leaves the limit empty when the daily share is not set', () => {
    const data = buildExport([rec('food', 100, '2026-12-01')], categories, { monthlyIncomeKopecks: 3_000_000 }, dec);
    expect(data.days.every((d) => d.limit === null)).toBe(true);
    expect(data.expenses).toHaveLength(1);
  });

  it('shows the category a record belongs to now', () => {
    const other = cat('other', 'Other');
    const data = buildExport([rec('other', 100, '2026-12-01'), rec('gone', 50, '2026-12-01')], [other], settings, dec);
    expect(data.expenses.map((e) => e.category)).toEqual(['Other', 'Unknown']);
  });
});

describe('exportPeriods', () => {
  const records = [rec('food', 1, '2026-10-12'), rec('food', 1, '2026-11-20'), rec('food', 1, '2026-12-03'), rec('food', 1, '2026-09-01', { isDeleted: 1 })];

  it('offers this and the previous period, months with expenses and all time', () => {
    const periods = exportPeriods('2026-12-09', { payday: 25, salaries: [] }, records);
    expect(periods.map((p) => p.label)).toEqual([
      'This period (25 Nov – 24 Dec)',
      'Previous period (25 Oct – 24 Nov)',
      'December 2026',
      'November 2026',
      'October 2026',
      'All time',
    ]);
    expect(periods[2].range).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(periods.at(-1)!.range).toEqual({ from: '2026-10-12', to: '2026-12-09' });
  });

  it('follows payday 31 into a short February', () => {
    expect(exportPeriods('2027-02-28', { payday: 31, salaries: [] }, [])[0].range).toEqual({ from: '2027-02-28', to: '2027-03-30' });
  });

  it('offers no months and no All time without expenses', () => {
    expect(exportPeriods('2026-12-09', { payday: 25, salaries: [] }, []).map((p) => p.id)).toEqual(['current', 'previous']);
  });
});

describe('exportFileName', () => {
  it('is named after the period', () => {
    expect(exportFileName({ from: '2026-11-25', to: '2026-12-24' })).toBe('finance-2026-11-25_2026-12-24.xlsx');
    expect(exportFileName({ from: '2026-11-20', to: '2026-12-09' })).toBe('finance-2026-11-20_2026-12-09.xlsx');
  });
});
