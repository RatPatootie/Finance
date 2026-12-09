import { addDays, DateKey } from '../date/kyiv-date';
import { BudgetSettings, DEFAULT_SETTINGS, Expense, Salary } from '../db/models';
import { budgetWalk, computeBudget, dailyLimit, isCounted, NO_FROZEN, paydaysBetween, paySummary, periodEnd, periodStart } from './budget';
import {
  incomeSince,
  lastSalary,
  nextScheduledPayday,
  payCalendar,
  PaySchedule,
  pendingPayday,
  salaryAction,
  scheduledPayday,
} from './salary';

let seq = 0;
function salary(forPayday: DateKey, date: DateKey, amountKopecks = 3_000_000, createdAt = `${date}T08:00:00.000Z`): Salary {
  return { id: `s${seq++}`, amountKopecks, date, forPayday, createdAt, updatedAt: createdAt, isDeleted: 0 };
}

function schedule(payday: number, confirmedFrom: DateKey | undefined, salaries: Salary[] = []): PaySchedule {
  return { payday, confirmedFrom, salaries };
}

function period(s: PaySchedule, day: DateKey, today = day) {
  const { from, to } = payCalendar(s, day, today).period(day, today);
  return { from, to };
}

describe('scheduled paydays', () => {
  it('clamps to the end of a short month', () => {
    expect(scheduledPayday(2027 * 12 + 1, 31)).toBe('2027-02-28');
    expect(scheduledPayday(2028 * 12 + 1, 30)).toBe('2028-02-29');
    expect(nextScheduledPayday('2026-12-25', 25)).toBe('2027-01-25');
    expect(nextScheduledPayday('2026-12-24', 25)).toBe('2026-12-25');
  });
});

describe('pendingPayday', () => {
  const NOV = salary('2026-11-25', '2026-11-25');

  it('is the payday once it comes, with no salary added', () => {
    expect(pendingPayday('2026-12-25', schedule(25, '2026-12-01', [NOV]))).toBe('2026-12-25');
  });

  it('is nothing before the payday', () => {
    expect(pendingPayday('2026-12-24', schedule(25, '2026-11-01', [NOV]))).toBeNull();
  });

  it('is nothing when the salary was added early', () => {
    expect(pendingPayday('2026-12-25', schedule(25, '2026-11-01', [NOV, salary('2026-12-25', '2026-12-23')]))).toBeNull();
  });

  it('ignores a removed salary', () => {
    const removed = { ...salary('2026-12-25', '2026-12-25'), isDeleted: 1 as const };
    expect(pendingPayday('2026-12-26', schedule(25, '2026-11-01', [NOV, removed]))).toBe('2026-12-25');
  });

  it('counts payday 31 as the last day of February', () => {
    expect(pendingPayday('2027-02-28', schedule(31, '2027-01-01'))).toBe('2027-02-28');
  });

  it('moves on to the next payday when a salary was never added', () => {
    expect(pendingPayday('2027-01-26', schedule(25, '2026-12-01'))).toBe('2027-01-25');
  });

  it('is never a payday before confirming started', () => {
    expect(pendingPayday('2026-11-30', schedule(25, '2026-12-01'))).toBeNull();
    expect(pendingPayday('2026-11-30', schedule(25, undefined))).toBeNull();
  });
});

describe('budget period with salaries', () => {
  it('runs payday to payday when salaries come on time', () => {
    const s = schedule(25, '2026-11-01', [salary('2026-11-25', '2026-11-25')]);
    expect(period(s, '2026-12-03')).toEqual({ from: '2026-11-25', to: '2026-12-24' });
  });

  it('is the calendar month for payday 1', () => {
    const s = schedule(1, '2026-10-15', [salary('2026-11-01', '2026-11-01')]);
    expect(period(s, '2026-11-24')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
  });

  it('starts on the day an early salary is added', () => {
    const s = schedule(25, '2026-11-01', [salary('2026-11-25', '2026-11-25'), salary('2026-12-25', '2026-12-23')]);
    expect(period(s, '2026-12-23')).toEqual({ from: '2026-12-23', to: '2027-01-24' });
    expect(period(s, '2026-12-22', '2026-12-23')).toEqual({ from: '2026-11-25', to: '2026-12-22' });
  });

  it('keeps the old period running while the salary is late', () => {
    const s = schedule(25, '2026-11-01', [salary('2026-11-25', '2026-11-25')]);
    expect(period(s, '2026-12-26')).toEqual({ from: '2026-11-25', to: '2026-12-26' });
  });

  it('starts a new period on the day a late salary arrives', () => {
    const s = schedule(25, '2026-11-01', [salary('2026-11-25', '2026-11-25'), salary('2026-12-25', '2026-12-27')]);
    expect(period(s, '2026-12-27')).toEqual({ from: '2026-12-27', to: '2027-01-24' });
    expect(period(s, '2026-12-26', '2026-12-27')).toEqual({ from: '2026-11-25', to: '2026-12-26' });
    expect(period(s, '2026-12-26', '2027-01-10')).toEqual({ from: '2026-11-25', to: '2026-12-26' });
  });

  it('starts a period on the next payday when a salary is never added', () => {
    const s = schedule(25, '2026-11-01', [salary('2026-11-25', '2026-11-25')]);
    expect(period(s, '2027-01-25').from).toBe('2027-01-25');
    expect(period(s, '2027-01-24', '2027-01-25')).toEqual({ from: '2026-11-25', to: '2027-01-24' });
  });

  it('starts on the last day of February for payday 31', () => {
    const s = schedule(31, '2027-01-01', [salary('2027-01-31', '2027-01-31'), salary('2027-02-28', '2027-02-28')]);
    expect(period(s, '2027-02-28').from).toBe('2027-02-28');
  });

  it('uses payday starts before confirming started', () => {
    const s = schedule(25, '2026-12-26');
    expect(period(s, '2026-12-25')).toEqual({ from: '2026-12-25', to: '2027-01-24' });
  });

  it('gives the same answer whatever window it is asked in', () => {
    const s = schedule(25, '2026-01-01', [salary('2026-01-25', '2026-01-25')]);
    for (const day of ['2026-03-10', '2026-06-10', '2026-09-10', '2027-04-10']) {
      expect(payCalendar(s, day).startOf(day)).toBe(payCalendar(s, '2026-01-01', day).startOf(day));
    }
  });
});

describe('income in the balance', () => {
  const base: BudgetSettings = {
    ...DEFAULT_SETTINGS,
    balanceKopecks: 1_000_000,
    balanceSetAt: '2026-12-24T07:00:00.000Z',
    balanceDate: '2026-12-24',
    monthlyIncomeKopecks: 3_000_000,
    payday: 25,
    confirmedSalaryFrom: '2026-12-01',
  };

  it('adds nothing on payday by itself', () => {
    expect(incomeSince(base, [], '2026-12-25', paydaysBetween)).toBe(0);
  });

  it('adds an added salary', () => {
    expect(incomeSince(base, [salary('2026-12-25', '2026-12-25')], '2026-12-25', paydaysBetween)).toBe(3_000_000);
  });

  it('leaves out a salary added before the balance was saved that day', () => {
    const settings = { ...base, balanceSetAt: '2026-12-25T08:00:00.000Z', balanceDate: '2026-12-25' };
    const early = salary('2026-12-25', '2026-12-25', 3_000_000, '2026-12-25T07:00:00.000Z');
    const later = salary('2026-12-25', '2026-12-25', 100, '2026-12-25T09:00:00.000Z');
    expect(incomeSince(settings, [early, later], '2026-12-25', paydaysBetween)).toBe(100);
  });

  it('keeps automatic income for paydays before the update', () => {
    const settings = { ...base, balanceSetAt: '2026-11-20T07:00:00.000Z', balanceDate: '2026-11-20', confirmedSalaryFrom: '2026-12-02' };
    expect(incomeSince(settings, [], '2026-12-01', paydaysBetween)).toBe(3_000_000);
    expect(incomeSince(settings, [], '2026-12-25', paydaysBetween)).toBe(3_000_000);
  });

  it('adds the February payday 31 automatically before confirming started', () => {
    const settings = { ...base, payday: 31, balanceSetAt: '2027-02-10T07:00:00.000Z', balanceDate: '2027-02-10', confirmedSalaryFrom: '2027-03-01' };
    expect(incomeSince(settings, [], '2027-02-28', paydaysBetween)).toBe(3_000_000);
  });

  it('adds the payday of the update day itself automatically', () => {
    const settings = { ...base, balanceSetAt: '2026-12-20T07:00:00.000Z', balanceDate: '2026-12-20', confirmedSalaryFrom: '2026-12-26' };
    expect(incomeSince(settings, [], '2026-12-25', paydaysBetween)).toBe(3_000_000);
    expect(pendingPayday('2027-01-25', schedule(25, '2026-12-26'))).toBe('2027-01-25');
  });

  it('ignores removed salaries and future-dated ones', () => {
    const removed = { ...salary('2026-12-25', '2026-12-25'), isDeleted: 1 as const };
    expect(incomeSince(base, [removed, salary('2027-01-25', '2027-01-25')], '2026-12-25', paydaysBetween)).toBe(0);
  });
});

describe('salary actions and last salary', () => {
  it('offers early before payday, late after it, and nothing to add once added', () => {
    const nov = salary('2026-11-25', '2026-11-25');
    expect(salaryAction('2026-12-23', schedule(25, '2026-11-01', [nov]))).toEqual({ kind: 'early', forPayday: '2026-12-25' });
    expect(salaryAction('2026-12-28', schedule(25, '2026-11-01', [nov]))).toEqual({ kind: 'late', forPayday: '2026-12-25' });
    const early = salary('2026-12-25', '2026-12-23');
    expect(salaryAction('2026-12-24', schedule(25, '2026-11-01', [nov, early]))).toEqual({ kind: 'added', on: '2026-12-23' });
    expect(salaryAction('2026-12-24', schedule(25, undefined, []))).toBeNull();
  });

  it('picks the latest live salary', () => {
    const a = salary('2026-11-25', '2026-11-25');
    const b = salary('2026-12-25', '2026-12-23');
    const removed = { ...salary('2027-01-25', '2027-01-25'), isDeleted: 1 as const };
    expect(lastSalary([a, b, removed])).toBe(b);
    expect(lastSalary([])).toBeUndefined();
  });
});

describe('budget with salaries', () => {
  const settings: BudgetSettings = {
    ...DEFAULT_SETTINGS,
    balanceKopecks: 0,
    balanceSetAt: '2026-11-01T07:00:00.000Z',
    balanceDate: '2026-11-01',
    monthlyIncomeKopecks: 3_000_000,
    dailySharePercent: 40,
    payday: 25,
    confirmedSalaryFrom: '2026-11-01',
  };
  const nov = salary('2026-11-25', '2026-11-25');

  it('restarts the carry-over on the day of an early salary', () => {
    const records: Expense[] = [];
    const salaries = [nov, salary('2026-12-25', '2026-12-23')];
    const walk = budgetWalk(settings, records, '2026-12-22', '2026-12-23', new Set(), salaries)!;
    expect(walk.get('2026-12-22')!.available).toBeGreaterThan(dailyLimit(settings, '2026-12-22')!);
    expect(walk.get('2026-12-23')!.available).toBe(dailyLimit(settings, '2026-12-23'));
  });

  it('counts days to payday from an early salary', () => {
    const summary = paySummary(settings, [], '2026-12-23', new Set(), [nov, salary('2026-12-25', '2026-12-23')]);
    expect(summary.daysToPayday).toBe(33);
  });

  it('counts 30 days to payday when the salary comes on the day', () => {
    expect(paySummary(settings, [], '2026-11-25', new Set(), [nov]).daysToPayday).toBe(30);
  });

  it('shows a late payday as days ago, with the old period still covered', () => {
    const summary = paySummary(settings, [], '2026-12-27', new Set(), [nov]);
    expect(summary.daysToPayday).toBe(-2);
    expect(summary.daysPassed).toBe(summary.daysTotal);
  });
});

describe('without confirmed salaries nothing changes', () => {
  function random(seed: number) {
    let x = seed;
    return () => {
      x = (x * 1103515245 + 12345) % 2147483648;
      return x / 2147483648;
    };
  }

  function legacy(settings: BudgetSettings, expenses: Expense[], today: DateKey) {
    let spent = 0;
    for (const e of expenses) if (isCounted(e, settings)) spent += e.amountKopecks;
    const balance = settings.balanceKopecks! + settings.monthlyIncomeKopecks * paydaysBetween(settings.balanceDate!, today, settings.payday) - spent;
    const start = periodStart(today, settings.payday);
    let carry = 0;
    let figures = { available: 0, left: 0 };
    for (let day = start; day <= today; day = addDays(day, 1)) {
      const limit = dailyLimit(settings, day) ?? 0;
      const daySpent = expenses.filter((e) => !e.isDeleted && e.date === day).reduce((a, e) => a + e.amountKopecks, 0);
      figures = { available: carry + limit, left: carry + limit - daySpent };
      carry = figures.left;
    }
    return { balance, ...figures, end: periodEnd(today, settings.payday) };
  }

  it('matches the old rules on 500 random data sets', () => {
    const next = random(42);
    for (let run = 0; run < 500; run++) {
      const payday = 1 + Math.floor(next() * 31);
      const today = addDays('2026-01-01', Math.floor(next() * 900));
      const balanceDate = addDays(today, -Math.floor(next() * 120));
      const settings: BudgetSettings = {
        ...DEFAULT_SETTINGS,
        balanceKopecks: Math.floor(next() * 5_000_000),
        balanceSetAt: `${balanceDate}T06:00:00.000Z`,
        balanceDate,
        monthlyIncomeKopecks: Math.floor(next() * 6_000_000),
        dailySharePercent: 1 + Math.floor(next() * 100),
        payday,
      };
      const expenses: Expense[] = Array.from({ length: Math.floor(next() * 30) }, (_, i) => {
        const date = addDays(today, -Math.floor(next() * 60));
        return {
          id: `e${i}`,
          amountKopecks: 1 + Math.floor(next() * 200_000),
          categoryId: 'c',
          date,
          createdAt: `${date}T09:00:00.000Z`,
          updatedAt: `${date}T09:00:00.000Z`,
          isDeleted: next() < 0.1 ? 1 : 0,
        };
      });
      const strays = [salary(today, today)];
      const b = computeBudget(settings, expenses, today, NO_FROZEN, expenses, new Set(), strays)!;
      const old = legacy(settings, expenses, today);
      expect([b.balance, b.available, b.left]).toEqual([old.balance, old.available, old.left]);
      const p = paySummary(settings, expenses, today, new Set(), strays);
      expect(addDays(today, p.daysToPayday - 1)).toBe(old.end);
    }
  });
});
