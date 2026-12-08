import { addDays, DateKey } from './kyiv-date';

const monthTitleFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' });

export function startOfMonth(day: DateKey): DateKey {
  return `${day.slice(0, 7)}-01`;
}

export function addMonths(first: DateKey, months: number): DateKey {
  const [y, m] = first.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 10);
}

export function monthDays(first: DateKey): DateKey[] {
  const [y, m] = first.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

export function formatMonthTitle(first: DateKey): string {
  const [y, m] = first.split('-').map(Number);
  return monthTitleFormat.format(new Date(Date.UTC(y, m - 1, 1)));
}
