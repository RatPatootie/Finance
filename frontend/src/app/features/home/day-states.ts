import { DayFigures, dayState, DayState } from '../../core/budget/budget';
import { DateKey } from '../../core/date/kyiv-date';
import { Expense } from '../../core/db/models';

export const DAY_STATE_TEXT: Record<DayState, string> = {
  none: 'no spending',
  ok: 'within the limit',
  over: 'over the limit',
  unknown: 'spending, no limit set',
};

export function dayStates(
  days: readonly DateKey[],
  records: readonly Expense[],
  figures: ReadonlyMap<DateKey, DayFigures> | null,
  ignoredIds: ReadonlySet<string>,
  today: DateKey,
): Map<DateKey, DayState> {
  const byDay = new Map<DateKey, Expense[]>();
  for (const r of records) {
    const list = byDay.get(r.date);
    if (list) list.push(r);
    else byDay.set(r.date, [r]);
  }
  return new Map(
    days.map((key) => [key, key > today ? 'none' : dayState(byDay.get(key) ?? [], figures?.get(key), ignoredIds)] as const),
  );
}
