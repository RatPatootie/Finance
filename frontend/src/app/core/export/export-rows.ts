import { dailyLimit } from '../budget/budget';
import { PaySchedule } from '../budget/salary';
import { addDays, DateKey } from '../date/kyiv-date';
import { BudgetSettings, Category, categoryType, countsInBudget, Expense } from '../db/models';
import { DateRange, periodRange } from '../stats/stats';

export type ExportType = 'Expense' | 'Frozen' | 'Return';

export interface ExpenseRow {
  date: DateKey;
  category: string;
  amount: number;
  type: ExportType;
  inBudget: boolean;
}

export interface CategoryRow {
  name: string;
  amount: number;
  share: number | null;
}

export interface DayRow {
  date: DateKey;
  budgetSpent: number;
  allSpent: number;
  limit: number | null;
}

export interface ExportData {
  range: DateRange;
  expenses: ExpenseRow[];
  spending: CategoryRow[];
  spendingTotal: number;
  frozen: CategoryRow[];
  days: DayRow[];
}

export interface ExportPeriod {
  id: string;
  label: string;
  range: DateRange;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = MONTHS.map((m) => m.slice(0, 3));

export function buildExport(
  records: readonly Expense[],
  categories: readonly Category[],
  settings: Pick<BudgetSettings, 'monthlyIncomeKopecks' | 'dailySharePercent'>,
  range: DateRange,
): ExportData {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const inRange = records
    .filter((r) => !r.isDeleted && r.date >= range.from && r.date <= range.to)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  const expenses: ExpenseRow[] = [];
  const spendingSums = new Map<string, number>();
  const frozenSums = new Map<string, number>();
  const budgetByDay = new Map<DateKey, number>();
  const allByDay = new Map<DateKey, number>();
  for (const r of inRange) {
    const category = byId.get(r.categoryId);
    const frozen = !!category && categoryType(category) === 'frozen';
    const type: ExportType = frozen ? (r.kind === 'return' ? 'Return' : 'Frozen') : 'Expense';
    const inBudget = !frozen && (!category || countsInBudget(category));
    expenses.push({ date: r.date, category: category?.name ?? 'Unknown', amount: r.amountKopecks, type, inBudget });
    if (frozen) {
      const sign = type === 'Return' ? -1 : 1;
      frozenSums.set(r.categoryId, (frozenSums.get(r.categoryId) ?? 0) + sign * r.amountKopecks);
      continue;
    }
    spendingSums.set(r.categoryId, (spendingSums.get(r.categoryId) ?? 0) + r.amountKopecks);
    allByDay.set(r.date, (allByDay.get(r.date) ?? 0) + r.amountKopecks);
    if (inBudget) budgetByDay.set(r.date, (budgetByDay.get(r.date) ?? 0) + r.amountKopecks);
  }

  const name = (id: string) => byId.get(id)?.name ?? 'Unknown';
  const sorted = (sums: Map<string, number>) =>
    [...sums].map(([id, amount]) => ({ name: name(id), amount })).sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'uk'));
  const spendingTotal = [...spendingSums.values()].reduce((a, b) => a + b, 0);
  const spending = withShares(sorted(spendingSums), spendingTotal);
  const frozen = sorted(frozenSums).map((c) => ({ ...c, share: null }));

  const days: DayRow[] = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    days.push({ date: day, budgetSpent: budgetByDay.get(day) ?? 0, allSpent: allByDay.get(day) ?? 0, limit: dailyLimit(settings, day) });
  }
  return { range, expenses, spending, spendingTotal, frozen, days };
}

// Largest remainder, so the whole percents add up to 100 as on the statistics screen.
function withShares(rows: { name: string; amount: number }[], total: number): CategoryRow[] {
  if (total <= 0) return rows.map((r) => ({ ...r, share: 0 }));
  const exact = rows.map((r) => (r.amount * 100) / total);
  const percents = exact.map(Math.floor);
  let missing = 100 - percents.reduce((a, b) => a + b, 0);
  for (const i of exact.map((e, i) => i).sort((a, b) => exact[b] - percents[b] - (exact[a] - percents[a]) || a - b)) {
    if (missing <= 0) break;
    percents[i]++;
    missing--;
  }
  return rows.map((r, i) => ({ ...r, share: percents[i] / 100 }));
}

export function exportPeriods(today: DateKey, schedule: PaySchedule, records: readonly Expense[]): ExportPeriod[] {
  const current = periodRange(today, schedule, 0);
  const previous = periodRange(today, schedule, -1);
  const live = records.filter((r) => !r.isDeleted);
  const months = [...new Set(live.map((r) => r.date.slice(0, 7)))].sort().reverse();
  const periods: ExportPeriod[] = [
    { id: 'current', label: `This period (${short(current.from)} – ${short(current.to)})`, range: current },
    { id: 'previous', label: `Previous period (${short(previous.from)} – ${short(previous.to)})`, range: previous },
    ...months.map((m) => ({ id: m, label: monthLabel(m), range: monthRange(m) })),
  ];
  if (live.length) {
    const first = live.reduce((min, r) => (r.date < min ? r.date : min), live[0].date);
    const last = live.reduce((max, r) => (r.date > max ? r.date : max), today);
    periods.push({ id: 'all', label: 'All time', range: { from: first, to: last } });
  }
  return periods;
}

export function exportFileName(range: DateRange): string {
  return `finance-${range.from}_${range.to}.xlsx`;
}

function short(day: DateKey): string {
  const [, m, d] = day.split('-').map(Number);
  return `${d} ${SHORT[m - 1]}`;
}

function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

function monthRange(month: string): DateRange {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}
