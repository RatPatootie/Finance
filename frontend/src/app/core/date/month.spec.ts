import { addMonths, formatMonthTitle, monthDays, startOfMonth } from './month';

describe('month helpers', () => {
  it('finds the first day of the month', () => {
    expect(startOfMonth('2026-12-08')).toBe('2026-12-01');
  });

  it('adds and subtracts months across a year end', () => {
    expect(addMonths('2026-12-01', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-01', -1)).toBe('2026-12-01');
    expect(addMonths('2026-12-01', -12)).toBe('2025-12-01');
  });

  it('lists every day of a month, short months included', () => {
    expect(monthDays('2026-12-01')).toHaveLength(31);
    expect(monthDays('2027-02-01').at(-1)).toBe('2027-02-28');
    expect(monthDays('2028-02-01').at(-1)).toBe('2028-02-29');
  });

  it('titles a month', () => {
    expect(formatMonthTitle('2026-12-01')).toBe('December 2026');
  });
});
