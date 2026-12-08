# Tasks

## 1. Stats calculations

- [x] 1.1 Add `core/stats/stats.ts` with `periodRange`, `periodTotals`, `compareWithPrevious`, `categoryShares` and `dailyBars`, reusing `periodStart`, `periodEnd`, `dailyLimit` and the frozen and not-in-budget id sets
- [x] 1.2 Unit tests for `periodRange`:
  - current period;
  - one and several periods back;
  - payday 25 across a year end;
  - payday 31 with February
- [x] 1.3 Unit tests for `periodTotals`:
  - current period up to today;
  - past period;
  - frozen and deleted records left out;
  - not-in-budget categories included;
  - empty period;
  - average rounded down
- [x] 1.4 Unit tests for `compareWithPrevious`: more, less, same, and a shorter previous period
- [x] 1.5 Unit tests for `categoryShares`:
  - order;
  - ties by name;
  - whole percents add up to 100;
  - hidden or removed categories keep their name;
  - frozen left out
- [x] 1.6 Unit tests for `dailyBars`:
  - over and within the limit;
  - no daily share;
  - no bars after today;
  - the limit per day in a 31-day and a 28-day month
- [x] 1.7 Add `ExpenseRepository.between(from, to)` as an indexed live query, with a test

## 2. Statistics screen

- [x] 2.1 Add the `/stats` route and `StatsPage`:
  - back button;
  - period title;
  - previous and next arrows (next disabled on the current period)
- [x] 2.2 Add the totals block: spent, average a day, comparison text
- [x] 2.3 Add the `StatsDonut` SVG component and the category list (name, amount, percent), with "No expenses in this period" when empty
- [x] 2.4 Add the `StatsBars` SVG component: daily bars coloured by state, a dashed limit line, and an accessible summary
- [x] 2.5 Add the statistics icon to the home header, next to the gear
- [x] 2.6 Component specs:
  - open from home and back;
  - switching periods;
  - totals text;
  - list order;
  - empty period;
  - no daily share;
  - no stored record changes

## 3. Month calendar

- [x] 3.1 Pull the per-day state logic out of `WeekStrip` into a shared helper; keep the week strip specs green
- [x] 3.2 Make the week label a button with a calendar icon
- [x] 3.3 Add `MonthSheet`:
  - month title;
  - Monday-first grid;
  - colours, today ring and chosen mark;
  - arrows and swipe;
  - no future months;
  - future days dimmed
- [x] 3.4 Wire `HomePage`: open the sheet on the chosen day's month; on a pick, choose the day and move the week strip to its week
- [x] 3.5 Specs:
  - open the month;
  - colours match the strip;
  - previous month;
  - no future months;
  - choose a day from another week;
  - future day ignored;
  - close without choosing

## 4. Check and document

- [x] 4.1 Run `ng test` and the prod build; no new warnings, style budgets kept
- [x] 4.2 Check on port 8081 with scratch data only:
  - statistics for the current and a past period;
  - charts in light and dark themes;
  - the month sheet and picking a day;
  - offline;
  - a 320px-wide screen
- [x] 4.3 Update the README feature list
