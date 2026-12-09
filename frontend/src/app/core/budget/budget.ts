import { addDays, DateKey } from '../date/kyiv-date';
import { BudgetSettings, Expense, Salary } from '../db/models';
import { incomeSince, payCalendar, scheduleOf } from './salary';

export type BudgetStatus = 'green' | 'yellow' | 'red';

export interface Budget {
  balance: number;
  frozen: number;
  limit: number | null;
  available: number | null;
  spentToday: number;
  left: number | null;
  status: BudgetStatus | null;
}

export interface FrozenInfo {
  ids: ReadonlySet<string>;
  total: number;
}

export const NO_FROZEN: FrozenInfo = { ids: new Set(), total: 0 };

export interface FrozenTotals {
  byCategory: ReadonlyMap<string, number>;
  total: number;
}

export function frozenTotals(records: readonly Expense[], frozenIds: ReadonlySet<string>, day: DateKey): FrozenTotals {
  const sums = new Map<string, number>();
  for (const r of records) {
    if (r.isDeleted || r.date > day || !frozenIds.has(r.categoryId)) continue;
    const signed = r.kind === 'return' ? -r.amountKopecks : r.amountKopecks;
    sums.set(r.categoryId, (sums.get(r.categoryId) ?? 0) + signed);
  }
  const byCategory = new Map<string, number>();
  let total = 0;
  for (const [id, sum] of sums) {
    const clamped = Math.max(0, sum);
    byCategory.set(id, clamped);
    total += clamped;
  }
  return { byCategory, total };
}

const YELLOW_NUM = 4;
const YELLOW_DEN = 5;

function parts(key: DateKey): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number);
  return [y, m, d];
}

function toKey(y: number, m: number, d: number): DateKey {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function daysLeftInMonth(today: DateKey): number {
  const [y, m, d] = parts(today);
  return daysInMonth(y, m) - d + 1;
}

export function paydaysBetween(fromExclusive: DateKey, toInclusive: DateKey, payday: number): number {
  if (toInclusive <= fromExclusive) return 0;
  let [y, m] = parts(fromExclusive);
  const [toY, toM] = parts(toInclusive);
  let count = 0;
  while (y < toY || (y === toY && m <= toM)) {
    const day = toKey(y, m, Math.min(payday, daysInMonth(y, m)));
    if (day > fromExclusive && day <= toInclusive) count++;
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return count;
}

// Expenses recorded before the balance was saved are already inside it.
export function isCounted(expense: Expense, settings: BudgetSettings): boolean {
  if (expense.isDeleted || settings.balanceDate === null || settings.balanceSetAt === null) return false;
  if (expense.date > settings.balanceDate) return true;
  return expense.date === settings.balanceDate && expense.createdAt >= settings.balanceSetAt;
}

export function dailyLimit(settings: Pick<BudgetSettings, 'monthlyIncomeKopecks' | 'dailySharePercent'>, day: DateKey): number | null {
  const share = settings.dailySharePercent;
  if (share === undefined || share === null) return null;
  const [y, m] = parts(day);
  return Math.floor((settings.monthlyIncomeKopecks * share) / (100 * daysInMonth(y, m)));
}

export function spentOn(day: DateKey, records: readonly Expense[], ignoredIds: ReadonlySet<string>): number {
  let sum = 0;
  for (const r of records) {
    if (!r.isDeleted && r.date === day && !ignoredIds.has(r.categoryId)) sum += r.amountKopecks;
  }
  return sum;
}

export function spendingStatus(available: number, spent: number): BudgetStatus {
  if (available <= 0 || spent > available) return 'red';
  if (spent * YELLOW_DEN >= available * YELLOW_NUM) return 'yellow';
  return 'green';
}

export function periodStart(day: DateKey, resetDay: number): DateKey {
  const [y, m, d] = parts(day);
  const thisMonth = Math.min(resetDay, daysInMonth(y, m));
  if (d >= thisMonth) return toKey(y, m, thisMonth);
  const [py, pm] = m === 1 ? [y - 1, 12] : [y, m - 1];
  return toKey(py, pm, Math.min(resetDay, daysInMonth(py, pm)));
}

export function periodEnd(day: DateKey, resetDay: number): DateKey {
  const [y, m] = parts(periodStart(day, resetDay));
  const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1];
  return addDays(toKey(ny, nm, Math.min(resetDay, daysInMonth(ny, nm))), -1);
}

export interface DayFigures {
  day: DateKey;
  limit: number;
  spent: number;
  available: number;
  endLeft: number;
}

// Carry restarts on every period's first day, so a range may span two periods.
export function budgetWalk(
  settings: BudgetSettings,
  records: readonly Expense[],
  from: DateKey,
  to: DateKey,
  ignoredIds: ReadonlySet<string>,
  salaries: readonly Salary[] = [],
): Map<DateKey, DayFigures> | null {
  if (dailyLimit(settings, from) === null) return null;
  const calendar = payCalendar(scheduleOf(settings, salaries), from, to);
  const start = calendar.startOf(from);
  const byDay = new Map<DateKey, number>();
  for (const r of records) {
    if (r.isDeleted || ignoredIds.has(r.categoryId) || r.date < start || r.date > to) continue;
    byDay.set(r.date, (byDay.get(r.date) ?? 0) + r.amountKopecks);
  }
  const result = new Map<DateKey, DayFigures>();
  let carry = 0;
  for (let day = start; day <= to; day = addDays(day, 1)) {
    if (calendar.isStart(day)) carry = 0;
    const limit = dailyLimit(settings, day) ?? 0;
    const spent = byDay.get(day) ?? 0;
    const available = carry + limit;
    const endLeft = available - spent;
    if (day >= from) result.set(day, { day, limit, spent, available, endLeft });
    carry = endLeft;
  }
  return result;
}

export function computeBudget(
  settings: BudgetSettings,
  expenses: readonly Expense[],
  today: DateKey,
  frozen: FrozenInfo = NO_FROZEN,
  periodRecords: readonly Expense[] = expenses,
  excludedIds: ReadonlySet<string> = new Set(),
  salaries: readonly Salary[] = [],
): Budget | null {
  if (settings.balanceKopecks === null || settings.balanceDate === null) return null;

  let spentSinceBalance = 0;
  for (const e of expenses) {
    if (frozen.ids.has(e.categoryId) || !isCounted(e, settings)) continue;
    spentSinceBalance += e.amountKopecks;
  }
  const income = incomeSince(settings, salaries, today, paydaysBetween);
  const balance = settings.balanceKopecks + income - spentSinceBalance;

  const ignored = new Set([...frozen.ids, ...excludedIds]);
  const start = payCalendar(scheduleOf(settings, salaries), today).startOf(today);
  const figures = budgetWalk(settings, periodRecords, start, today, ignored, salaries)?.get(today);
  if (!figures) {
    return { balance, frozen: frozen.total, limit: null, available: null, spentToday: spentOn(today, periodRecords, ignored), left: null, status: null };
  }
  return {
    balance,
    frozen: frozen.total,
    limit: figures.limit,
    available: figures.available,
    spentToday: figures.spent,
    left: figures.endLeft,
    status: spendingStatus(figures.available, figures.spent),
  };
}

export type DayState = 'none' | 'ok' | 'over' | 'unknown';

export function dayState(dayRecords: readonly Expense[], figures: DayFigures | null | undefined, ignoredIds: ReadonlySet<string>): DayState {
  if (figures) return figures.spent > figures.limit ? 'over' : 'ok';
  return dayRecords.some((e) => !e.isDeleted && !ignoredIds.has(e.categoryId)) ? 'unknown' : 'none';
}

export interface PaySummary {
  daysTotal: number;
  daysPassed: number;
  daysToPayday: number;
  budget: number | null;
  budgetSoFar: number | null;
  spent: number;
  pace: number | null;
  top: { categoryId: string; amount: number }[];
}

function daysFrom(from: DateKey, to: DateKey): number {
  const [fy, fm, fd] = parts(from);
  const [ty, tm, td] = parts(to);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

export function paySummary(
  settings: BudgetSettings,
  records: readonly Expense[],
  today: DateKey,
  ignoredIds: ReadonlySet<string>,
  salaries: readonly Salary[] = [],
): PaySummary {
  const { from: start, to: end, nextPayday } = payCalendar(scheduleOf(settings, salaries), today).period(today, today);
  const byCategory = new Map<string, number>();
  let spent = 0;
  for (const r of records) {
    if (r.isDeleted || ignoredIds.has(r.categoryId) || r.date < start || r.date > today) continue;
    spent += r.amountKopecks;
    byCategory.set(r.categoryId, (byCategory.get(r.categoryId) ?? 0) + r.amountKopecks);
  }
  const top = [...byCategory]
    .map(([categoryId, amount]) => ({ categoryId, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  let budget: number | null = null;
  let budgetSoFar: number | null = null;
  if (dailyLimit(settings, today) !== null) {
    budget = 0;
    budgetSoFar = 0;
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const limit = dailyLimit(settings, day) ?? 0;
      budget += limit;
      if (day <= today) budgetSoFar += limit;
    }
  }
  return {
    daysTotal: daysFrom(start, end) + 1,
    daysPassed: daysFrom(start, today) + 1,
    daysToPayday: daysFrom(today, nextPayday),
    budget,
    budgetSoFar,
    spent,
    pace: budgetSoFar === null ? null : budgetSoFar - spent,
    top,
  };
}
