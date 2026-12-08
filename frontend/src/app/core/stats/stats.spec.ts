import { Category, Expense } from '../db/models';
import { categoryShares, compareWithPrevious, comparisonText, dailyBars, periodRange, periodTotals } from './stats';

let seq = 0;
function rec(amountKopecks: number, date: string, categoryId = 'food', extra: Partial<Expense> = {}): Expense {
  seq++;
  return {
    id: `e${seq}`,
    amountKopecks,
    categoryId,
    date,
    createdAt: `${date}T10:00:00.000Z`,
    updatedAt: `${date}T10:00:00.000Z`,
    isDeleted: 0,
    ...extra,
  };
}

function cat(id: string, name: string, extra: Partial<Category> = {}): Category {
  return { id, name, sortOrder: 0, isHidden: 0, isDeleted: 0, updatedAt: '2026-01-01T00:00:00.000Z', ...extra };
}

const NONE = new Set<string>();
const FROZEN = new Set(['savings']);
const DEC = { from: '2026-12-01', to: '2026-12-31' };
const NOV = { from: '2026-11-01', to: '2026-11-30' };

describe('periodRange', () => {
  it('gives the current period', () => {
    expect(periodRange('2026-12-08', 25, 0)).toEqual({ from: '2026-11-25', to: '2026-12-24' });
    expect(periodRange('2026-12-08', 1, 0)).toEqual(DEC);
  });

  it('goes one and several periods back', () => {
    expect(periodRange('2026-12-08', 1, -1)).toEqual(NOV);
    expect(periodRange('2026-12-08', 1, -3)).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('crosses a year end with payday 25', () => {
    expect(periodRange('2027-01-10', 25, 0)).toEqual({ from: '2026-12-25', to: '2027-01-24' });
    expect(periodRange('2027-01-10', 25, -1)).toEqual({ from: '2026-11-25', to: '2026-12-24' });
  });

  it('handles payday 31 with February', () => {
    expect(periodRange('2027-03-10', 31, 0)).toEqual({ from: '2027-02-28', to: '2027-03-30' });
    expect(periodRange('2027-03-10', 31, -1)).toEqual({ from: '2027-01-31', to: '2027-02-27' });
  });
});

describe('periodTotals', () => {
  it('counts the current period up to today', () => {
    const records = [rec(150_000, '2026-12-01'), rec(250_000, '2026-12-08'), rec(99_900, '2026-12-09')];
    expect(periodTotals(records, NONE, DEC, '2026-12-08')).toEqual({ spent: 400_000, days: 8, average: 50_000 });
  });

  it('counts a whole past period', () => {
    const records = [rec(900_000, '2026-11-15'), rec(5_000, '2026-10-31')];
    expect(periodTotals(records, NONE, NOV, '2026-12-08')).toEqual({ spent: 900_000, days: 30, average: 30_000 });
  });

  it('leaves out frozen and deleted records', () => {
    const records = [rec(30_000, '2026-12-02'), rec(10_000, '2026-12-02', 'food', { isDeleted: 1 }), rec(200_000, '2026-12-02', 'savings')];
    expect(periodTotals(records, FROZEN, DEC, '2026-12-08').spent).toBe(30_000);
  });

  it('includes categories outside the daily budget', () => {
    const records = [rec(800_000, '2026-12-01', 'rent'), rec(1_000, '2026-12-01')];
    expect(periodTotals(records, FROZEN, DEC, '2026-12-08').spent).toBe(801_000);
  });

  it('gives zero for an empty period', () => {
    expect(periodTotals([], NONE, DEC, '2026-12-08')).toEqual({ spent: 0, days: 8, average: 0 });
  });

  it('rounds the average down', () => {
    expect(periodTotals([rec(1_000, '2026-12-01')], NONE, DEC, '2026-12-03').average).toBe(333);
  });
});

describe('compareWithPrevious', () => {
  it('reports more over the same number of days', () => {
    const records = [rec(400_000, '2026-12-05'), rec(350_000, '2026-11-08'), rec(100_000, '2026-11-09')];
    const diff = compareWithPrevious(records, NONE, DEC, NOV, '2026-12-08');
    expect(diff).toBe(50_000);
    expect(comparisonText(diff).replace(/\s/g, ' ')).toBe('500,00 ₴ more than last period');
  });

  it('reports less for a past period', () => {
    const records = [rec(900_000, '2026-11-10'), rec(1_000_000, '2026-10-10')];
    const diff = compareWithPrevious(records, NONE, NOV, { from: '2026-10-01', to: '2026-10-31' }, '2026-12-08');
    expect(diff).toBe(-100_000);
    expect(comparisonText(diff).replace(/\s/g, ' ')).toBe('1 000,00 ₴ less than last period');
  });

  it('reports the same', () => {
    const records = [rec(5_000, '2026-12-01'), rec(5_000, '2026-11-01')];
    const diff = compareWithPrevious(records, NONE, DEC, NOV, '2026-12-08');
    expect(diff).toBe(0);
    expect(comparisonText(diff)).toBe('Same as last period');
  });

  it('uses all of a shorter previous period', () => {
    const mar = { from: '2027-03-01', to: '2027-03-31' };
    const feb = { from: '2027-02-01', to: '2027-02-28' };
    const records = [rec(10_000, '2027-03-31'), rec(3_000, '2027-02-28'), rec(7_000, '2027-03-01')];
    expect(compareWithPrevious(records, NONE, mar, feb, '2027-03-31')).toBe(17_000 - 3_000);
  });
});

describe('categoryShares', () => {
  const cats = [cat('food', 'Food'), cat('transport', 'Transport'), cat('fun', 'Fun'), cat('savings', 'Savings', { type: 'frozen' })];

  it('orders by amount, largest first', () => {
    const records = [rec(100_000, '2026-12-02', 'transport'), rec(300_000, '2026-12-03', 'food')];
    expect(categoryShares(records, cats, FROZEN, DEC, '2026-12-08')).toEqual([
      { categoryId: 'food', name: 'Food', amount: 300_000, percent: 75 },
      { categoryId: 'transport', name: 'Transport', amount: 100_000, percent: 25 },
    ]);
  });

  it('breaks ties by name', () => {
    const records = [rec(50_000, '2026-12-02', 'fun'), rec(50_000, '2026-12-02', 'food')];
    expect(categoryShares(records, cats, FROZEN, DEC, '2026-12-08').map((s) => s.name)).toEqual(['Food', 'Fun']);
  });

  it('makes the whole percents add up to 100', () => {
    const records = [rec(100, '2026-12-02', 'food'), rec(100, '2026-12-02', 'fun'), rec(100, '2026-12-02', 'transport')];
    const shares = categoryShares(records, cats, FROZEN, DEC, '2026-12-08');
    expect(shares.map((s) => s.percent)).toEqual([34, 33, 33]);
  });

  it('keeps the name of hidden or removed categories', () => {
    const gone = [cat('fun', 'Fun', { isHidden: 1 }), cat('old', 'Old', { isDeleted: 1 })];
    const records = [rec(20_000, '2026-12-02', 'fun'), rec(10_000, '2026-12-02', 'old')];
    expect(categoryShares(records, gone, NONE, DEC, '2026-12-08').map((s) => [s.name, s.amount])).toEqual([
      ['Fun', 20_000],
      ['Old', 10_000],
    ]);
  });

  it('leaves frozen out', () => {
    const records = [rec(20_000, '2026-12-02', 'savings'), rec(10_000, '2026-12-02', 'food')];
    expect(categoryShares(records, cats, FROZEN, DEC, '2026-12-08')).toEqual([
      { categoryId: 'food', name: 'Food', amount: 10_000, percent: 100 },
    ]);
  });
});

describe('dailyBars', () => {
  const withShare = { monthlyIncomeKopecks: 3_100_000, dailySharePercent: 40 };

  it('marks days over and within the limit', () => {
    const records = [rec(52_000, '2026-12-03'), rec(15_000, '2026-12-04'), rec(90_000, '2026-12-04', 'rent')];
    const bars = dailyBars(records, withShare, new Set(['rent']), DEC, '2026-12-08');
    expect(bars).toHaveLength(31);
    expect(bars[2]).toEqual({ day: '2026-12-03', spent: 52_000, limit: 40_000, state: 'over' });
    expect(bars[3]).toEqual({ day: '2026-12-04', spent: 15_000, limit: 40_000, state: 'ok' });
  });

  it('is neutral with no daily share', () => {
    const bars = dailyBars([rec(52_000, '2026-12-03')], { monthlyIncomeKopecks: 3_100_000 }, NONE, DEC, '2026-12-08');
    expect(bars[2]).toEqual({ day: '2026-12-03', spent: 52_000, limit: null, state: 'neutral' });
  });

  it('has no bars after today', () => {
    const bars = dailyBars([rec(5_000, '2026-12-09')], withShare, NONE, DEC, '2026-12-08');
    expect(bars.slice(8).every((b) => b.state === 'future' && b.spent === 0)).toBe(true);
    expect(bars[7].state).toBe('ok');
  });

  it('takes the limit of each day’s month', () => {
    const range = { from: '2027-01-25', to: '2027-02-24' };
    const bars = dailyBars([], { monthlyIncomeKopecks: 3_100_000, dailySharePercent: 40 }, NONE, range, '2027-03-01');
    expect(bars.find((b) => b.day === '2027-01-31')!.limit).toBe(40_000);
    expect(bars.find((b) => b.day === '2027-02-01')!.limit).toBe(Math.floor((3_100_000 * 40) / (100 * 28)));
  });
});
