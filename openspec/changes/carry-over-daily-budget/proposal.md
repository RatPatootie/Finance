# Proposal

## Why

Each day's budget currently stands alone: overspending today has no effect on tomorrow, and saving today is lost. The user wants what is left (or overspent) to carry over day to day within a budget period, so a big expense can leave tomorrow already in the minus. Some categories (such as rent) should not count against the daily budget at all. And when looking at a past day, the user wants to see what was spent and what was left.

## What Changes

Frontend only. Touches stored data: two new optional fields. No schema change, and nothing is rewritten or deleted.

- **Budget period.** A new "Budget reset day" setting (1–31, default 1; past the end of a short month it moves to the last day). The period runs from the latest reset day up to the day before the next one.
- **Carry-over.**
  - Available today = the sum of the daily limits from the period start through today − the budget spending in the period before today.
  - Left today = available today − spent today.
  - Unspent money carries forward and overspending carries forward as a minus. Both start again on the reset day.
  - The daily limit per day (income × share % ÷ days in that day's month) is unchanged.
- **Budget spending** = non-deleted expenses outside Frozen categories, in categories counted in the daily budget.
- **Per-category switch "Counts in daily budget"**, on by default. Turning it off keeps the category's expenses in the balance and in the lists, but leaves them out of the daily budget. Frozen categories don't show the switch.
- **Status and bar** are measured against today's available amount instead of the bare daily limit.
- **Past days.** When a past day is chosen in the week strip, the list shows that day's spending and how much was left at its end. The day's square is red when that end-of-day amount is below zero.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `daily-budget`:
  - new requirements for the budget period, carry-over and budget spending;
  - "Left for today" and "Spending status" use the available amount.
- `budget-settings`: a new "Budget reset day".
- `category-management`: a new "Counts in daily budget" switch on each category.
- `week-overview`: "Day colours" use the end-of-day amount, and a new requirement shows what was left on a chosen past day.
- `expense-entry`: "Today's budget bar" is measured against today's available amount.

## Impact

- **Code:**
  - `core/budget/budget.ts`: period, carry-over and an end-of-day amount;
  - `BudgetService`: a records query for the period;
  - `models.ts`: `BudgetSettings.budgetResetDay?`, `Category.inDailyBudget?`;
  - the settings and category repositories;
  - Settings (reset-day row, category switch);
  - the home page (day header);
  - the week strip;
  - specs.
- **User data:**
  - missing `budgetResetDay` reads as 1, and missing `inDailyBudget` reads as on;
  - existing expenses and categories are untouched.
- **Behaviour change for current users:** from the update on, "left today" includes what was carried over since the start of the current period.
