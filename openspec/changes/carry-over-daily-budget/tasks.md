# Tasks

All work is in `frontend/`. Follow `frontend/CLAUDE.md`, including "User data".

## 1. Data and settings

- [x] 1.1 Add `BudgetSettings.budgetResetDay?` with `setBudgetResetDay` (whole 1–31), and `Category.inDailyBudget?` with `CategoryRepository.setInDailyBudget`. Verify specs for saving, rejecting values outside the range, and old settings and category rows reading back as reset day 1 and in-budget, with everything else unchanged.

## 2. Calculation

- [x] 2.1 Add `periodStart`/`periodEnd`. Verify specs for every "Budget period" scenario, plus a period across a year end and reset day 29–31 in February of leap and non-leap years.
- [x] 2.2 Add the day-by-day walk (limit, spent, available, end-left) and budget spending (excluding frozen and out-of-budget categories). Change `computeBudget` to return `available` and use it for `left` and the status. Verify specs for every scenario in the `daily-budget` delta: 700,00 carried forward, −600,00 today and −200,00 tomorrow, a clean new period, −100,00 at the end of Tuesday, "Rent" not counting, and the status boundaries against the available amount.
- [x] 2.3 Update `BudgetService` (the period records query and a `dayFigures(day)` lookup) and the week strip's `dayState` to use the end-of-day amount. Verify service and week-strip specs for the "Day colours" scenarios.

## 3. UI

- [x] 3.1 Settings: add the "Budget reset day" row (the payday grid with a title), and the "Counts in daily budget" switch in the Normal category sheet (not shown for Frozen). Verify specs for picking 25, the switch saving and the switch being hidden for Frozen.
- [x] 3.2 Lists and home: mark "not in budget" rows, show "X ₴ left / over" for a chosen past day, and measure the bar against the available amount. Verify home specs for both "A past day shows what was left" scenarios, the carry-over bar at 50 % and the "not in budget" mark.

## 4. Integration checks

- [x] 4.1 Run `npm test -- --watch=false` and `npm run build`. Verify both pass with no new warnings.
- [x] 4.2 In a production build at 375×812, with data in the previous version's shape, verify nothing is lost and the defaults apply. Then set reset day 25, turn "Counts in daily budget" off for one category, add a large expense, and verify tomorrow's square and amount, in light and dark, offline included.
- [x] 4.3 Update the README formulas and features, and verify that they match the app.

## 5. Revision: payday is the reset day

- [x] 5.1 Start periods on payday, remove the reset-day row and setter, and keep a stored `budgetResetDay` untouched. Verify specs that a stored reset day is ignored for the period and kept by later writes, and that Settings shows no reset-day row.
- [x] 5.2 Colour each day by its own spending against its own limit (green with no spending). Verify budget and week-strip specs for a no-spend day after an overspent day, and an overspent day with money carried in.
- [x] 5.3 Run all tests and the build, and check the home screen and Settings in a production build.

## Workflow follow-up

- Review with the user before committing.
- Then apply `add-swipe-gestures`, which shows the period summary on the back of the budget card.
