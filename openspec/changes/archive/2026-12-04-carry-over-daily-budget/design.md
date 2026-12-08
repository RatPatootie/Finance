# Design

## Context

- `dailyLimit(settings, day)` gives one day's limit from income × share ÷ days in that day's month.
- `computeBudget` returns `{ balance, frozen, limit, spentToday, left, status }`.
- `BudgetService` reads today's records with `forDate$`, and the week strip uses `limitFor(day)` with `dayState`.
- Categories have `type`. Settings have `payday` and a payday grid sheet.

## Goals / Non-Goals

**Goals:**
- Carry-over inside a period, with a configurable reset day.
- A per-category budget switch.
- The end-of-day amount for past days.

**Non-Goals:**
- A per-expense override.
- Carrying over across periods.
- A history of setting changes (past days use the current income, share and reset day).

## Decisions

1. **Period helpers on date keys.**
   - `periodStart(day, resetDay)`: the latest date ≤ `day` on the reset day, clamped to the month length.
   - `periodEnd`: the day before the next start.
   - Pure functions on `YYYY-MM-DD` keys, the same approach as `paydaysBetween`.
2. **One running sum.**
   - `budgetDays(settings, records, from, to, budgetIds)` walks day by day from the period start and returns, for each day, its `limit`, `spent`, `available` (limit + carry) and `endLeft`.
   - Today's figures and every week square come from the same walk, so they can't disagree.
   - Cost: at most 31 days × a few hundred records, done in `computed`.
3. **What counts.** `isBudgetSpending(e, frozenIds, excludedIds)`: not deleted, not frozen, and the category's `inDailyBudget !== false`.
4. **The result type.** `computeBudget` adds `available` and keeps `limit` (today's base limit). `left = available − spentToday`, and the status and bar use `available`.
5. **Data.**
   - `BudgetService` gets one more live query: `between$(periodStart(min of today and the shown week start), today)`.
   - The query restarts when the period start changes. The week strip uses the period that contains each day.
6. **Settings UI.**
   - A "Budget reset day" row reuses `PaydaySheet` with a title input ("Budget reset day").
   - The category sheet gets a switch row, saved with rename (`CategoryRepository.setInDailyBudget(id, on)`).
7. **List UI.**
   - Rows of excluded categories get a "· not in budget" mark, like the frozen mark.
   - For a past day, the day header shows "X ₴ left" (or "X ₴ over") beside the total, in the status colour.

## Risks / Trade-offs

- [Current users see a different "left today" after updating, because carry-over starts from the current period's first day] → Expected and noted in the proposal. Nothing stored changes.
- [Changing the reset day reshapes past periods] → Accepted, as there's no history. The colours always reflect the current settings.

## Migration Plan

- **No Dexie version change.** The new fields `BudgetSettings.budgetResetDay?` and `Category.inDailyBudget?` are optional.
- **Old rows:** a missing reset day reads as 1, and a missing `inDailyBudget` reads as on. Nothing is backfilled.
- **Older cached build:** it ignores the unknown fields.
- **Tests:** specs write a settings row and categories in the previous version's shape and check that they read back with these defaults and unchanged values.

## Revision: payday is the reset day

After review, the user chose to drop the separate reset day and to judge each day's colour on its own.

- The period start is `periodStart(day, settings.payday)`. The Settings row and `setBudgetResetDay` are removed.
- `BudgetSettings.budgetResetDay?` stays in the model, unread, so a value saved by an earlier build stays stored unchanged.
- `dayState` compares the day's budget spending with that day's limit, without carry-over. A day with no spending is green when a daily share is set. The past-day "left / over" amount still uses carry-over.
- `BudgetService` reads one records query for the period, shared by the budget and the pay summary, because both now start on payday.
