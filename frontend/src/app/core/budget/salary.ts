import { addDays, DateKey } from '../date/kyiv-date';
import { BudgetSettings, Salary } from '../db/models';

export interface PaySchedule {
  payday: number;
  confirmedFrom?: DateKey;
  salaries: readonly Salary[];
}

export interface PeriodInfo {
  from: DateKey;
  to: DateKey;
  nextPayday: DateKey;
}

interface Start {
  day: DateKey;
}

export function scheduleOf(settings: Pick<BudgetSettings, 'payday' | 'confirmedSalaryFrom'>, salaries: readonly Salary[] = []): PaySchedule {
  return { payday: settings.payday, confirmedFrom: settings.confirmedSalaryFrom, salaries };
}

function parts(key: DateKey): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number);
  return [y, m, d];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function monthIndex(key: DateKey): number {
  const [y, m] = parts(key);
  return y * 12 + (m - 1);
}

export function scheduledPayday(index: number, payday: number): DateKey {
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  const d = Math.min(payday, daysInMonth(y, m));
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function isLegacy(payday: DateKey, schedule: PaySchedule): boolean {
  return schedule.confirmedFrom === undefined || payday < schedule.confirmedFrom;
}

function salaryFor(payday: DateKey, salaries: readonly Salary[]): Salary | undefined {
  let found: Salary | undefined;
  for (const s of salaries) {
    if (s.isDeleted || s.forPayday !== payday) continue;
    if (!found || s.date < found.date) found = s;
  }
  return found;
}

// A payday without its salary lets the running period go on, but only across one payday.
function starts(schedule: PaySchedule, fromDay: DateKey, toDay: DateKey): DateKey[] {
  // Starting from the last automatic payday keeps the outcome the same whatever window is asked for.
  const near = monthIndex(fromDay) - 2;
  const first = schedule.confirmedFrom === undefined ? near : Math.min(near, monthIndex(schedule.confirmedFrom) - 1);
  const last = monthIndex(toDay) + 2;
  const result = new Set<DateKey>();
  let lastStartedFor = first - 2;
  for (let i = first; i <= last; i++) {
    const payday = scheduledPayday(i, schedule.payday);
    const salary = isLegacy(payday, schedule) ? undefined : salaryFor(payday, schedule.salaries);
    if (isLegacy(payday, schedule)) {
      result.add(payday);
    } else if (salary) {
      result.add(salary.date);
    } else if (lastStartedFor === i - 1) {
      continue;
    } else {
      result.add(payday);
    }
    lastStartedFor = i;
  }
  return [...result].sort();
}

function lastAtOrBefore(sorted: readonly DateKey[], day: DateKey): DateKey {
  let found = sorted[0];
  for (const s of sorted) {
    if (s > day) break;
    found = s;
  }
  return found;
}

function firstAfter(sorted: readonly DateKey[], day: DateKey): DateKey | undefined {
  return sorted.find((s) => s > day);
}

export function nextScheduledPayday(day: DateKey, payday: number): DateKey {
  const index = monthIndex(day);
  const thisMonth = scheduledPayday(index, payday);
  return thisMonth > day ? thisMonth : scheduledPayday(index + 1, payday);
}

export function latestScheduledPayday(day: DateKey, payday: number): DateKey {
  const index = monthIndex(day);
  const thisMonth = scheduledPayday(index, payday);
  return thisMonth <= day ? thisMonth : scheduledPayday(index - 1, payday);
}

export class PayCalendar {
  private readonly sorted: DateKey[];
  private readonly startSet: ReadonlySet<DateKey>;

  constructor(
    private readonly schedule: PaySchedule,
    fromDay: DateKey,
    toDay: DateKey,
  ) {
    this.sorted = starts(schedule, fromDay, toDay);
    this.startSet = new Set(this.sorted);
  }

  isStart(day: DateKey): boolean {
    return this.startSet.has(day);
  }

  startOf(day: DateKey): DateKey {
    return lastAtOrBefore(this.sorted, day);
  }

  // `today` lets a late period run on past its expected end.
  period(day: DateKey, today: DateKey): PeriodInfo {
    const from = this.startOf(day);
    const nextPayday = nextScheduledPayday(paydayOfStart(from, this.schedule), this.schedule.payday);
    const next = firstAfter(this.sorted, from);
    let to: DateKey;
    if (next !== undefined && next <= nextPayday) to = addDays(next, -1);
    else if (today >= nextPayday && from <= today) to = next !== undefined && next <= today ? addDays(next, -1) : today;
    else to = addDays(nextPayday, -1);
    return { from, to, nextPayday };
  }
}

// A salary's start belongs to the payday it was added for, early or late; any other start is a payday itself.
function paydayOfStart(start: DateKey, schedule: PaySchedule): DateKey {
  for (const s of schedule.salaries) {
    if (!s.isDeleted && s.date === start && !isLegacy(s.forPayday, schedule)) return s.forPayday;
  }
  return latestScheduledPayday(start, schedule.payday);
}

export function payCalendar(schedule: PaySchedule, fromDay: DateKey, toDay: DateKey = fromDay): PayCalendar {
  return new PayCalendar(schedule, fromDay, toDay);
}

export function pendingPayday(today: DateKey, schedule: PaySchedule): DateKey | null {
  const payday = latestScheduledPayday(today, schedule.payday);
  if (isLegacy(payday, schedule)) return null;
  return salaryFor(payday, schedule.salaries) ? null : payday;
}

export function salaryForPayday(payday: DateKey, schedule: PaySchedule): Salary | undefined {
  return salaryFor(payday, schedule.salaries);
}

export function lastSalary(salaries: readonly Salary[]): Salary | undefined {
  let found: Salary | undefined;
  for (const s of salaries) {
    if (s.isDeleted) continue;
    if (!found || s.date > found.date || (s.date === found.date && s.createdAt > found.createdAt)) found = s;
  }
  return found;
}

export type SalaryAction = { kind: 'late'; forPayday: DateKey } | { kind: 'early'; forPayday: DateKey } | { kind: 'added'; on: DateKey };

export function salaryAction(today: DateKey, schedule: PaySchedule): SalaryAction | null {
  if (schedule.confirmedFrom === undefined) return null;
  const pending = pendingPayday(today, schedule);
  if (pending) return { kind: 'late', forPayday: pending };
  const next = nextScheduledPayday(today, schedule.payday);
  if (isLegacy(next, schedule)) return null;
  const added = salaryFor(next, schedule.salaries);
  return added ? { kind: 'added', on: added.date } : { kind: 'early', forPayday: next };
}

// Income in the balance: the automatic income of paydays before confirming started, plus added salaries.
export function incomeSince(
  settings: Pick<BudgetSettings, 'balanceDate' | 'balanceSetAt' | 'monthlyIncomeKopecks' | 'payday' | 'confirmedSalaryFrom'>,
  salaries: readonly Salary[],
  today: DateKey,
  paydaysBetween: (fromExclusive: DateKey, toInclusive: DateKey, payday: number) => number,
): number {
  const { balanceDate, balanceSetAt } = settings;
  if (balanceDate === null || balanceSetAt === null) return 0;
  const confirmed = settings.confirmedSalaryFrom;
  const autoUntil = confirmed === undefined || confirmed > today ? today : addDays(confirmed, -1);
  let income = settings.monthlyIncomeKopecks * paydaysBetween(balanceDate, autoUntil, settings.payday);
  if (confirmed === undefined) return income;
  for (const s of salaries) {
    if (s.isDeleted || s.date > today) continue;
    if (s.date > balanceDate || (s.date === balanceDate && s.createdAt >= balanceSetAt)) income += s.amountKopecks;
  }
  return income;
}
