import { dailyLimit } from '../budget/budget';
import { payCalendar, PaySchedule } from '../budget/salary';
import { addDays, DateKey } from '../date/kyiv-date';
import { BudgetSettings, Category, Expense } from '../db/models';
import { formatUah } from '../money/money';

export interface DateRange {
  from: DateKey;
  to: DateKey;
}

export interface PeriodTotals {
  spent: number;
  days: number;
  average: number;
}

export interface CategoryShare {
  categoryId: string;
  name: string;
  amount: number;
  percent: number;
}

export type BarState = 'ok' | 'over' | 'neutral' | 'future';

export interface DailyBar {
  day: DateKey;
  spent: number;
  limit: number | null;
  state: BarState;
}

function daysFrom(from: DateKey, to: DateKey): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

function lastCounted(range: DateRange, today: DateKey): DateKey {
  return range.to < today ? range.to : today;
}

function sumIn(records: readonly Expense[], frozenIds: ReadonlySet<string>, from: DateKey, to: DateKey): number {
  let sum = 0;
  for (const r of records) {
    if (r.isDeleted || frozenIds.has(r.categoryId) || r.date < from || r.date > to) continue;
    sum += r.amountKopecks;
  }
  return sum;
}

export function periodRange(today: DateKey, schedule: number | PaySchedule, offset: number): DateRange {
  const pay: PaySchedule = typeof schedule === 'number' ? { payday: schedule, salaries: [] } : schedule;
  let from = payCalendar(pay, today).startOf(today);
  for (let i = 0; i > offset; i--) {
    const before = addDays(from, -1);
    from = payCalendar(pay, before).startOf(before);
  }
  return { from, to: payCalendar(pay, from, today).period(from, today).to };
}

export function periodTotals(records: readonly Expense[], frozenIds: ReadonlySet<string>, range: DateRange, today: DateKey): PeriodTotals {
  const last = lastCounted(range, today);
  if (last < range.from) return { spent: 0, days: 0, average: 0 };
  const spent = sumIn(records, frozenIds, range.from, last);
  const days = daysFrom(range.from, last) + 1;
  return { spent, days, average: Math.floor(spent / days) };
}

export function compareWithPrevious(
  records: readonly Expense[],
  frozenIds: ReadonlySet<string>,
  range: DateRange,
  previous: DateRange,
  today: DateKey,
): number {
  const current = periodTotals(records, frozenIds, range, today);
  const end = addDays(previous.from, current.days - 1);
  const before = sumIn(records, frozenIds, previous.from, end < previous.to ? end : previous.to);
  return current.spent - before;
}

export function comparisonText(difference: number): string {
  if (difference === 0) return 'Same as last period';
  return `${formatUah(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than last period`;
}

export function categoryShares(
  records: readonly Expense[],
  categories: readonly Category[],
  frozenIds: ReadonlySet<string>,
  range: DateRange,
  today: DateKey,
): CategoryShare[] {
  const last = lastCounted(range, today);
  const sums = new Map<string, number>();
  for (const r of records) {
    if (r.isDeleted || frozenIds.has(r.categoryId) || r.date < range.from || r.date > last) continue;
    sums.set(r.categoryId, (sums.get(r.categoryId) ?? 0) + r.amountKopecks);
  }
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const shares = [...sums]
    .filter(([, amount]) => amount > 0)
    .map(([categoryId, amount]) => ({ categoryId, name: names.get(categoryId) ?? 'Unknown', amount, percent: 0 }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'uk'));

  const total = shares.reduce((s, c) => s + c.amount, 0);
  if (total === 0) return shares;
  // Largest remainder, so the whole percents always add up to 100.
  const remainders = shares.map((s, i) => {
    const exact = (s.amount * 100) / total;
    s.percent = Math.floor(exact);
    return { i, rest: exact - s.percent };
  });
  let missing = 100 - shares.reduce((s, c) => s + c.percent, 0);
  for (const { i } of remainders.sort((a, b) => b.rest - a.rest || a.i - b.i)) {
    if (missing <= 0) break;
    shares[i].percent++;
    missing--;
  }
  return shares;
}

export function dailyBars(
  records: readonly Expense[],
  settings: Pick<BudgetSettings, 'monthlyIncomeKopecks' | 'dailySharePercent'>,
  ignoredIds: ReadonlySet<string>,
  range: DateRange,
  today: DateKey,
): DailyBar[] {
  const byDay = new Map<DateKey, number>();
  for (const r of records) {
    if (r.isDeleted || ignoredIds.has(r.categoryId) || r.date < range.from || r.date > range.to) continue;
    byDay.set(r.date, (byDay.get(r.date) ?? 0) + r.amountKopecks);
  }
  const bars: DailyBar[] = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    const limit = dailyLimit(settings, day);
    const spent = day > today ? 0 : (byDay.get(day) ?? 0);
    const state: BarState = day > today ? 'future' : limit === null ? 'neutral' : spent > limit ? 'over' : 'ok';
    bars.push({ day, spent, limit, state });
  }
  return bars;
}
