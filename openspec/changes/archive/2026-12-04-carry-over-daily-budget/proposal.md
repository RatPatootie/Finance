# Proposal

## Why

Each day's budget currently stands alone: overspending today has no effect on tomorrow, and saving today is lost. The user wants what is left (or overspent) to carry over day to day within a budget period, so a big expense can leave tomorrow already in the minus. Some categories (such as rent) should not count against the daily budget at all. And when looking at a past day, the user wants to see what was spent and what was left.

## What Changes

Frontend only. Touches stored data: two new optional fields. No schema change, and nothing is rewritten or deleted.

- **Budget period.** The period runs from payday up to the day before the next payday (past the end of a short month the payday moves to the last day). There is no separate reset-day setting.
- **Carry-over.**
  - Available today = the sum of the daily limits from the period start through today − the budget spending in the period before today.
  - Left today = available today − spent today.
  - Unspent money carries forward and overspending carries forward as a minus. Both start again on payday.
  - The daily limit per day (income × share % ÷ days in that day's month) is unchanged.
- **Budget spending** = non-deleted expenses outside Frozen categories, in categories counted in the daily budget.
- **Per-category switch "Counts in daily budget"**, on by default. Turning it off keeps the category's expenses in the balance and in the lists, but leaves them out of the daily budget. Frozen categories don't show the switch.
- **Status and bar** are measured against today's available amount instead of the bare daily limit.
- **Past days.** When a past day is chosen in the week strip, the list shows that day's spending and how much was left at its end (with carry-over). The day's square is judged on its own: green when that day's spending is within its daily limit (also with no spending), red when above it.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `daily-budget`:
  - new requirements for the budget period, carry-over and budget spending;
  - "Left for today" and "Spending status" use the available amount.
- `budget-settings`: the budget restarts on payday, with no separate reset day.
- `category-management`: a new "Counts in daily budget" switch on each category.
- `week-overview`: "Day colours" compare each day's spending with its own limit, and a new requirement shows what was left on a chosen past day.
- `expense-entry`: "Today's budget bar" is measured against today's available amount.

## Impact

- **Code:**
  - `core/budget/budget.ts`: period, carry-over and an end-of-day amount;
  - `BudgetService`: a records query for the period;
  - `models.ts`: `Category.inDailyBudget?`;
  - the settings and category repositories;
  - Settings (category switch, payday hint);
  - the home page (day header);
  - the week strip;
  - specs.
- **User data:**
  - missing `inDailyBudget` reads as on;
  - a `budgetResetDay` saved by an earlier build of this change is ignored and kept as stored;
  - existing expenses and categories are untouched.
- **Behaviour change for current users:** from the update on, "left today" includes what was carried over since the start of the current period.
