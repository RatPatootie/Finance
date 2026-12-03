import { BudgetSettings, DEFAULT_SETTINGS, Expense } from '../db/models';
import {
  budgetWalk,
  computeBudget,
  dailyLimit,
  daysLeftInMonth,
  dayState,
  frozenTotals,
  isCounted,
  paydaysBetween,
  paySummary,
  periodEnd,
  periodStart,
  spentOn,
} from './budget';

const settings = (s: Partial<BudgetSettings> = {}): BudgetSettings => ({
  ...DEFAULT_SETTINGS,
  balanceKopecks: 1_200_000,
  balanceSetAt: '2026-11-24T07:00:00.000Z', // 09:00 Kyiv
  balanceDate: '2026-11-24',
  ...s,
});

let n = 0;
const exp = (amountKopecks: number, date: string, createdAt = '2026-11-24T11:00:00.000Z', isDeleted: 0 | 1 = 0): Expense => ({
  id: `e${n++}`,
  amountKopecks,
  categoryId: 'c',
  date,
  createdAt,
  updatedAt: createdAt,
  isDeleted,
});

describe('daysLeftInMonth', () => {
  it.each([
    ['2026-11-30', 1],
    ['2026-11-24', 7],
    ['2026-12-01', 31],
    ['2027-02-28', 1],
    ['2028-02-29', 1],
    ['2028-02-28', 2],
  ])('%s -> %i', (day, left) => expect(daysLeftInMonth(day)).toBe(left));
});

describe('paydaysBetween', () => {
  it('does not count a payday on the anchor day itself', () => {
    expect(paydaysBetween('2026-11-24', '2026-11-30', 24)).toBe(0);
  });
  it('counts payday 25 on the 25th, not before', () => {
    expect(paydaysBetween('2026-11-24', '2026-11-24', 25)).toBe(0);
    expect(paydaysBetween('2026-11-24', '2026-11-25', 25)).toBe(1);
  });
  it('moves payday 31 to the last day of short months', () => {
    expect(paydaysBetween('2027-02-10', '2027-02-27', 31)).toBe(0);
    expect(paydaysBetween('2027-02-10', '2027-02-28', 31)).toBe(1);
    expect(paydaysBetween('2026-11-10', '2026-11-30', 31)).toBe(1);
  });
  it('counts two paydays across a month and year boundary', () => {
    expect(paydaysBetween('2026-11-24', '2027-01-05', 1)).toBe(2);
    expect(paydaysBetween('2026-11-24', '2027-01-05', 25)).toBe(2);
  });
  it('returns 0 for an empty range', () => {
    expect(paydaysBetween('2026-11-24', '2026-11-20', 22)).toBe(0);
  });
});

describe('isCounted', () => {
  const s = settings();
  it('counts an expense on the anchor day recorded after the balance was saved', () => {
    expect(isCounted(exp(1, '2026-11-24', '2026-11-24T07:00:00.000Z'), s)).toBe(true);
  });
  it('ignores an expense on the anchor day recorded before', () => {
    expect(isCounted(exp(1, '2026-11-24', '2026-11-24T06:00:00.000Z'), s)).toBe(false);
  });
  it('ignores a backdated expense before the anchor day, even if recorded later', () => {
    expect(isCounted(exp(1, '2026-11-20', '2026-11-25T10:00:00.000Z'), s)).toBe(false);
  });
  it('counts an expense dated after the anchor day', () => {
    expect(isCounted(exp(1, '2026-11-25', '2026-11-25T10:00:00.000Z'), s)).toBe(true);
  });
  it('ignores deleted expenses', () => {
    expect(isCounted(exp(1, '2026-11-25', '2026-11-25T10:00:00.000Z', 1), s)).toBe(false);
  });
});


const share = (s: Partial<BudgetSettings> = {}) =>
  settings({ monthlyIncomeKopecks: 3_000_000, dailySharePercent: 40, payday: 24, ...s });

describe('dailyLimit', () => {
  it.each([
    ['2026-11-24', 40_000],
    ['2026-12-05', 38_709],
    ['2027-02-10', 42_857],
    ['2028-02-10', 41_379],
  ])('30 000 x 40 %% on %s -> %i kopecks', (day, limit) => expect(dailyLimit(share(), day)).toBe(limit));

  it('is null until a share is set, 0 with no income', () => {
    expect(dailyLimit(settings({ monthlyIncomeKopecks: 3_000_000 }), '2026-11-24')).toBeNull();
    expect(dailyLimit(share({ monthlyIncomeKopecks: 0 }), '2026-11-24')).toBe(0);
  });
});

describe('spentOn', () => {
  it('adds non-deleted, non-frozen records of that day only', () => {
    const frozen = { ...exp(9_000, '2026-11-24'), categoryId: 'vac' };
    const records = [exp(1_000, '2026-11-24'), exp(2_000, '2026-11-24', undefined, 1), exp(4_000, '2026-11-23'), frozen];
    expect(spentOn('2026-11-24', records, new Set(['vac']))).toBe(1_000);
  });
});

describe('computeBudget', () => {
  it('is null until a balance is set', () => {
    expect(computeBudget(DEFAULT_SETTINGS, [], '2026-11-24')).toBeNull();
  });

  it('has a balance but no limit until a share is set', () => {
    expect(computeBudget(settings(), [], '2026-11-24')).toEqual({
      balance: 1_200_000,
      frozen: 0,
      limit: null,
      available: null,
      spentToday: 0,
      left: null,
      status: null,
    });
  });

  it('limit from income; spending today lowers left but not the limit', () => {
    const b = computeBudget(share(), [exp(15_000, '2026-11-24')], '2026-11-24')!;
    expect(b).toMatchObject({ balance: 1_185_000, limit: 40_000, spentToday: 15_000, left: 25_000, status: 'green' });
  });

  it('the balance does not change the limit, even when negative', () => {
    const b = computeBudget(share({ balanceKopecks: -500_000 }), [], '2026-11-24')!;
    expect(b).toMatchObject({ balance: -500_000, limit: 40_000, left: 40_000 });
  });

  it('spending recorded before the balance still counts for today, not for the balance', () => {
    const early = exp(10_000, '2026-11-24', '2026-11-24T06:00:00.000Z');
    const b = computeBudget(share(), [early], '2026-11-24')!;
    expect(b).toMatchObject({ balance: 1_200_000, spentToday: 10_000, left: 30_000 });
  });

  it('subtracts a backdated expense after the anchor day from the balance', () => {
    const s = share({ balanceDate: '2026-11-20', balanceSetAt: '2026-11-20T07:00:00.000Z', payday: 25 });
    const b = computeBudget(s, [exp(10_000, '2026-11-22', '2026-11-24T10:00:00.000Z')], '2026-11-24')!;
    expect(b).toMatchObject({ balance: 1_190_000, spentToday: 0, limit: 40_000 });
  });

  it('adds income on payday to the balance', () => {
    const s = share({ balanceKopecks: 1_000_000, payday: 25 });
    expect(computeBudget(s, [], '2026-11-24')!.balance).toBe(1_000_000);
    expect(computeBudget(s, [], '2026-11-25')!.balance).toBe(4_000_000);
  });

  it('over the limit: left is negative and red', () => {
    const b = computeBudget(share(), [exp(52_000, '2026-11-24')], '2026-11-24')!;
    expect(b).toMatchObject({ limit: 40_000, left: -12_000, status: 'red' });
  });

  describe('status boundaries with a 1 000,00 limit', () => {
    const s = share({ monthlyIncomeKopecks: 7_500_000 });
    const status = (spent: number) => computeBudget(s, [exp(spent, '2026-11-24')], '2026-11-24')!.status;
    it('the limit is 1 000,00', () => expect(computeBudget(s, [], '2026-11-24')!.limit).toBe(100_000));
    it.each([
      [79_999, 'green'],
      [80_000, 'yellow'],
      [100_000, 'yellow'],
      [100_001, 'red'],
    ])('spent %i -> %s', (spent, expected) => expect(status(spent)).toBe(expected));
  });

  it('limit 0 (no income) with nothing spent is red', () => {
    expect(computeBudget(share({ monthlyIncomeKopecks: 0 }), [], '2026-11-24')!.status).toBe('red');
  });
});

describe('frozen money', () => {
  const VAC = 'vac';
  const ids = new Set([VAC]);
  const rec = (amount: number, date: string, kind?: 'return', isDeleted: 0 | 1 = 0): Expense => ({
    ...exp(amount, date, '2026-11-24T08:00:00.000Z', isDeleted),
    categoryId: VAC,
    ...(kind ? { kind } : {}),
  });

  it('freeze, freeze, return = 1 800 per category and in total', () => {
    const t = frozenTotals([rec(200_000, '2026-11-20'), rec(50_000, '2026-11-21'), rec(70_000, '2026-11-22', 'return')], ids, '2026-11-24');
    expect(t.byCategory.get(VAC)).toBe(180_000);
    expect(t.total).toBe(180_000);
  });

  it('ignores deleted records, records after the day and other categories', () => {
    const t = frozenTotals(
      [rec(200_000, '2026-11-20', undefined, 1), rec(10_000, '2026-11-25'), exp(5_000, '2026-11-20'), rec(30_000, '2026-11-24')],
      ids,
      '2026-11-24',
    );
    expect(t.total).toBe(30_000);
  });

  it('a category never goes below 0', () => {
    expect(frozenTotals([rec(10_000, '2026-11-20'), rec(30_000, '2026-11-21', 'return')], ids, '2026-11-24').total).toBe(0);
  });

  it('a freeze changes neither the balance, today’s spending nor the limit', () => {
    const freeze = rec(200_000, '2026-11-24');
    const b = computeBudget(share(), [freeze], '2026-11-24', { ids, total: 200_000 })!;
    expect(b).toMatchObject({ balance: 1_200_000, frozen: 200_000, spentToday: 0, limit: 40_000, left: 40_000 });
  });
});

describe('budget period', () => {
  it.each([
    ['2026-11-24', 1, '2026-11-01', '2026-11-30'],
    ['2026-12-03', 25, '2026-11-25', '2026-12-24'],
    ['2026-11-25', 25, '2026-11-25', '2026-12-24'],
    ['2027-01-10', 25, '2026-12-25', '2027-01-24'],
    ['2027-02-28', 31, '2027-02-28', '2027-03-30'],
    ['2027-02-27', 31, '2027-01-31', '2027-02-27'],
    ['2028-02-29', 30, '2028-02-29', '2028-03-29'],
    ['2028-03-01', 29, '2028-02-29', '2028-03-28'],
  ])('%s with reset day %i -> %s .. %s', (day, reset, start, end) => {
    expect(periodStart(day, reset)).toBe(start);
    expect(periodEnd(day, reset)).toBe(end);
  });
});

describe('carry-over', () => {
  const none = new Set<string>();
  const at = (date: string, amount: number, categoryId = 'c') => ({ ...exp(amount, date, `${date}T08:00:00.000Z`), categoryId });
  const s = share({ payday: 23 });

  it('savings carry forward: 400 + 400 - 100 = 700 today', () => {
    const b = computeBudget(s, [], '2026-11-24', undefined, [at('2026-11-23', 10_000)])!;
    expect(b).toMatchObject({ limit: 40_000, available: 70_000, spentToday: 0, left: 70_000 });
  });

  it('a big expense makes today -600 and tomorrow -200', () => {
    const records = [at('2026-11-23', 100_000)];
    expect(computeBudget(s, [], '2026-11-23', undefined, records)!).toMatchObject({ left: -60_000, status: 'red' });
    const tomorrow = computeBudget(s, [], '2026-11-24', undefined, records)!;
    expect(tomorrow).toMatchObject({ available: -20_000, left: -20_000, status: 'red' });
  });

  it('restarts on payday, ignoring a reset day stored by an older build', () => {
    const records = [at('2026-11-22', 100_000)];
    const old = computeBudget(share({ payday: 23, budgetResetDay: 1 }), [], '2026-11-23', undefined, records)!;
    expect(old).toMatchObject({ available: 40_000, left: 40_000 });
  });

  it('a new period starts clean', () => {
    const records = [at('2026-11-30', 70_000)];
    const dec1 = computeBudget(share({ payday: 1 }), [], '2026-12-01', undefined, records)!;
    expect(dec1).toMatchObject({ available: 38_709, left: 38_709 });
  });

  it('left at the end of a past day: Mon 300, Tue 600 -> Tue ends at -100', () => {
    const walk = budgetWalk(s, [at('2026-11-23', 30_000), at('2026-11-24', 60_000)], '2026-11-23', '2026-11-24', none)!;
    expect(walk.get('2026-11-23')!.endLeft).toBe(10_000);
    expect(walk.get('2026-11-24')).toMatchObject({ available: 50_000, spent: 60_000, endLeft: -10_000 });
  });

  it('a range starting mid-period still counts spending from the period start', () => {
    const walk = budgetWalk(s, [at('2026-11-23', 30_000), at('2026-11-24', 10_000)], '2026-11-25', '2026-11-25', none)!;
    expect([...walk.keys()]).toEqual(['2026-11-25']);
    expect(walk.get('2026-11-25')).toMatchObject({ available: 80_000, endLeft: 80_000 });
  });

  it('a walk across a reset day restarts the carry', () => {
    const r = share({ payday: 25 });
    const walk = budgetWalk(r, [at('2026-11-24', 2_000_000)], '2026-11-24', '2026-11-25', none)!;
    expect(walk.get('2026-11-24')!.endLeft).toBeLessThan(0);
    expect(walk.get('2026-11-25')!.available).toBe(40_000);
  });

  it('categories left out of the budget lower the balance but not left today', () => {
    const rent = at('2026-11-24', 800_000, 'rent');
    const b = computeBudget(share(), [rent], '2026-11-24', undefined, [rent], new Set(['rent']))!;
    expect(b).toMatchObject({ balance: 400_000, spentToday: 0, left: 40_000 });
  });

  it('status is measured against the available amount', () => {
    const records = [at('2026-11-23', 0 + 1), at('2026-11-24', 64_000)];
    const b = computeBudget(s, [], '2026-11-24', undefined, records)!;
    expect(b.available).toBe(79_999);
    expect(b.status).toBe('yellow');
  });

  it('is null without a daily share', () => {
    expect(budgetWalk(settings(), [], '2026-11-24', '2026-11-24', none)).toBeNull();
  });
});

describe('dayState', () => {
  const none = new Set<string>();
  const at = (date: string, amount: number) => exp(amount, date, `${date}T08:00:00.000Z`);
  const fig = (spent: number, carry = 0) => ({
    day: '2026-11-20',
    limit: 40_000,
    spent,
    available: carry + 40_000,
    endLeft: carry + 40_000 - spent,
  });

  it("ok when the day's spending is within that day's limit, over when above it", () => {
    expect(dayState([at('2026-11-20', 40_000)], fig(40_000), none)).toBe('ok');
    expect(dayState([at('2026-11-20', 40_001)], fig(40_001), none)).toBe('over');
  });

  it('a day with no spending is ok, even when an earlier day left the carry-over below zero', () => {
    expect(dayState([], fig(0, -90_000), none)).toBe('ok');
  });

  it('ignores the carry-over: a day over its own limit is over even with money carried in', () => {
    expect(dayState([at('2026-11-20', 50_000)], fig(50_000, 30_000), none)).toBe('over');
  });

  it('without a daily share it is unknown with spending and none without', () => {
    expect(dayState([at('2026-11-20', 100)], null, none)).toBe('unknown');
    expect(dayState([], null, none)).toBe('none');
  });

  it('ignored or deleted records do not count', () => {
    const ids = new Set(['vac']);
    const freeze = { ...at('2026-11-29', 10_000), categoryId: 'vac' };
    const deleted = { ...at('2026-11-29', 10_000), isDeleted: 1 as const };
    expect(dayState([freeze, deleted], null, ids)).toBe('none');
  });
});

describe('paySummary', () => {
  const none = new Set<string>();
  const at = (date: string, amount: number, categoryId = 'food') => ({ ...exp(amount, date, `${date}T08:00:00.000Z`), categoryId });

  it('payday 25 on 4 Dec: 21 days to payday, 10 of 30 days passed, budget and pace', () => {
    const s = share({ payday: 25 });
    const p = paySummary(s, [at('2026-11-26', 200_000), at('2026-11-20', 999_999)], '2026-12-04', none);
    expect(p).toMatchObject({ daysTotal: 30, daysPassed: 10, daysToPayday: 21, spent: 200_000, budget: 1_169_016 });
    expect(p.budgetSoFar).toBe(6 * 40_000 + 4 * 38_709);
    expect(p.pace).toBe(6 * 40_000 + 4 * 38_709 - 200_000);
  });

  it('on payday a new pay period starts: 30 days to payday', () => {
    expect(paySummary(share({ payday: 25 }), [], '2026-11-25', none)).toMatchObject({ daysPassed: 1, daysToPayday: 30 });
  });

  it('top three categories by budget spending, largest first, ignored ones left out', () => {
    const records = [
      at('2026-11-02', 120_000, 'food'),
      at('2026-11-03', 50_000, 'transport'),
      at('2026-11-04', 30_000, 'fun'),
      at('2026-11-05', 10_000, 'health'),
      at('2026-11-06', 900_000, 'vac'),
    ];
    const p = paySummary(share({ payday: 1 }), records, '2026-11-24', new Set(['vac']));
    expect(p.top).toEqual([
      { categoryId: 'food', amount: 120_000 },
      { categoryId: 'transport', amount: 50_000 },
      { categoryId: 'fun', amount: 30_000 },
    ]);
  });

  it('without a daily share there is no budget or pace, but days and categories remain', () => {
    const p = paySummary(settings({ payday: 1 }), [at('2026-11-02', 100)], '2026-11-24', none);
    expect(p).toMatchObject({ budget: null, pace: null, daysToPayday: 7, spent: 100 });
  });
});
