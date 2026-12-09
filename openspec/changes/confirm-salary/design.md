# Design

## Context

- `core/budget/budget.ts`:
  - `computeBudget` adds `monthlyIncomeKopecks * paydaysBetween(balanceDate, today, payday)` to the balance;
  - `periodStart(day, payday)` and `periodEnd` are pure calendar functions;
  - `budgetWalk` resets the carry when `periodStart(day) === day`;
  - `core/stats` (`periodRange`) and the budget card use the same functions.
- `BudgetSettings` is one Dexie row (`id: 'budget'`). The schema is at version 2; other planned changes take versions 3 and 4.
- `frontend/CLAUDE.md`: additive schema only; old rows get values only in a Dexie `.upgrade()` callback; old data must calculate the same; and an old cached build must not break on new data.

## Goals / Non-Goals

**Goals:**
- Pure, fully tested period and balance functions that take salary records into account.
- No balance jump on update.
- Identical results for data without the new fields.

**Non-Goals:**
- Several incomes a month, or other income types.
- Notifications outside the app (iOS PWA push needs a backend; a possible later change).
- Changing how the daily limit is computed: it still uses the monthly income setting, not the added amount.

## Decisions

### 1. Data

```ts
interface Salary {
  id: string; amountKopecks: number;
  date: DateKey;            // day received (Kyiv)
  forPayday: DateKey;       // the scheduled payday it belongs to (clamped to month end)
  createdAt: string; updatedAt: string; isDeleted: Flag;
}
// BudgetSettings, both optional:
salaryRemindDaily?: boolean;     // missing → true
confirmedSalaryFrom?: DateKey;   // missing → never: automatic income, as today
```

- New Dexie version: `salaries: 'id, forPayday, date, updatedAt'`.
- The `.upgrade()` callback modifies the `settings` row with `id: 'budget'`, if it exists: `confirmedSalaryFrom = addDays(todayKyiv(), 1)`.
- When the settings row is created for the first time (first save of any budget setting), `confirmedSalaryFrom = addDays(today, 1)`. That is part of the save, not start-up code.
- A missing value means the old behaviour, so data without the field calculates exactly as today.
- Prompt state lives in `localStorage` (`finance.salaryPrompt = { forPayday, lastShownDay }`). It is device UI state, not user data.

### 2. Pure schedule functions (`core/budget/salary.ts`)
- `scheduledPayday(month, payday)` returns the payday clamped to the month's end.
- `pendingPayday(today, settings, salaries)` returns the latest scheduled payday that is ≤ today and ≥ `confirmedSalaryFrom`, has no non-deleted salary, and whose next scheduled payday is still after today. Otherwise it returns `null`.
- `periodStartWithSalaries(day, settings, salaries)`:
  1. take the scheduled paydays around `day`, newest first;
  2. for a payday before `confirmedSalaryFrom`, the start is the payday itself (the old rule);
  3. otherwise, the start is the salary's `date` if one exists for that payday;
  4. if there is no salary and the payday is ≤ `day`, skip back to the previous payday (late: the old period keeps running);
  5. pick the latest start that is ≤ `day`.
  - An early salary (`date < forPayday`) counts from its `date`.
- `periodEndWithSalaries` returns the day before the next start, or the day before the next scheduled payday when the next start is not known yet.
- The existing `periodStart` and `periodEnd` stay, unchanged, as the calendar fallback. The new functions call them.

### 3. Balance
`income = autoIncome(balanceDate, min(today, confirmedSalaryFrom − 1)) + Σ salaries counted after the balance`.
- A salary is counted when `date > balanceDate`, or when `date == balanceDate` and `createdAt > balanceSetAt` (the same rule as expenses).
- When `confirmedSalaryFrom` is missing, the result equals today's formula exactly. A property test checks this on random data.

### 4. Wiring
- `computeBudget`, `budgetWalk`, `periodRange` (stats) and the card's period take an optional `salaries` argument. They use the new functions only when `confirmedSalaryFrom` is set.
- `BudgetService` adds a live query on `salaries`.

### 5. UI
- **Home:** a `SalaryPromptSheet` (bottom sheet) opens once per day after the budget loads, when `pendingPayday` is set, the app is unlocked, and the prompt state allows it (`salaryRemindDaily`, or `lastShownDay` is unset for that payday).
  - "Add" opens the existing `AmountSheet`, pre-filled with `monthlyIncomeKopecks || null`.
  - The toast offers Undo, which soft-deletes the new salary.
- **Budget page:**
  - "Salary reminder" (Every day / Once);
  - "Salary arrived early" or "Add salary" (whichever applies, else disabled with "Added on …");
  - "Last salary" (edit amount / remove via soft delete).
  - The payday hint text is updated.
- **Card back:** if `pendingPayday` is set, show "Payday was N days ago".

## Risks / Trade-offs

- [An old cached build opens the new database] → the old build ignores the `salaries` table and the new fields, so it shows the old automatic income. That is wrong for a short time but harmless; nothing is written over the new data.
- [The user ignores the prompt and the balance stays low] → the card shows the payday has passed, and the Budget page offers "Add salary".
- [Undo or removing the last salary resets the period back] → this is intended (scenario "Remove by mistake"), and the carry-over is recomputed from records, so nothing is stored that could go stale.
- [Dexie version clash with `add-client-sync` or `add-recurring-expenses`] → whichever is implemented later takes the next number. All are additive.
- [Sync] → when `add-client-sync` is in, register the `salaries` table and the two settings fields (the server keeps the fields in `Extra`).

## Migration Plan

1. The new Dexie version adds `salaries` and an `.upgrade()` callback that sets `confirmedSalaryFrom` on the existing settings row to the day after the upgrade (Kyiv). No other field is touched.
2. Old rows without the new fields read as: reminder on, and automatic income (when `confirmedSalaryFrom` is missing).
3. A spec writes the settings and expenses the way version 2 did (with and without balance, `dailySharePercent` and `budgetResetDay`), upgrades, and checks that:
   - every stored field is unchanged;
   - `confirmedSalaryFrom` is tomorrow;
   - the balance and period for today equal the old build's results.
4. Rollback: older builds cannot open the newer database version, so rollback builds must keep the version declared. Salaries added in the meantime are ignored by an old build until it is re-deployed.
