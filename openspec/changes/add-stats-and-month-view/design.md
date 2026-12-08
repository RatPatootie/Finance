# Design

## Context

- **Existing building blocks.** `core/budget/budget.ts` already has:
  - `periodStart` and `periodEnd` (payday based);
  - `dailyLimit(settings, day)`, `spentOn` and `dayState`;
  - the frozen-id handling.

  `core/date/week.ts` has `formatRange`, `startOfWeek` and `weekDays`. The week strip (`features/home/week-strip`) already works out per-day states for 7 days. The app uses the `appSwipe` directive and `MatBottomSheet` sheets throughout.
- **No chart library.** None is installed (the project notes mention ngx-echarts, but it was never added).
- **Parallel change.** `rework-category-picker-and-settings` is a separate change in flight on its own branch. This change does not depend on it.

## Goals / Non-Goals

**Goals:**
- Read-only statistics computed on the device.
- Fast on an iPhone.
- No new dependency.
- No stored-data change.

**Non-Goals:**
- Choosing custom date ranges.
- Exporting.
- Tapping a chart bar to open the day.
- Statistics for frozen money.
- Category icons in the list (added by the other change when both have landed).

## Decisions

1. **Pure stats module `core/stats/stats.ts`.**
   - Functions:
     - `periodRange(today, payday, offset)` → `{ from, to }`, reusing `periodStart` and `periodEnd`;
     - `periodTotals(records, frozenIds, range, today)`;
     - `compareWithPrevious(...)`;
     - `categoryShares(records, categories, frozenIds, range, today)`;
     - `dailyBars(records, settings, ignoredIds, range, today)`.
   - Bars reuse `dailyLimit` and the same "ignored ids" set the week strip uses: frozen ids plus categories not in the budget. This keeps the colours identical to the strip.
   - Shares use the largest-remainder rule, so the whole percents add up to 100.
   - Ties are broken by name with `localeCompare(…, 'uk')`.
   - *Why pure functions:* every calculation gets unit tests, as the project rules require, and the page stays thin.

2. **Data source.** A live query over expenses for the shown range plus the previous period: `ExpenseRepository.between(from, to)`, an indexed `date` range. If an equivalent `since` is added by the other change, they are merged at archive time.
   - Categories come from `CategoryRepository.all`, which includes hidden and deleted rows, so removed categories keep their name.

3. **Charts as hand-written SVG components**: `StatsDonut` and `StatsBars`.
   - **Donut:** arcs from `stroke-dasharray` on circles. Up to 6 slices take theme colours from a fixed list; the rest are grouped as "Other" in the chart only, while the list still shows every category.
   - **Bars:** one `<rect>` per day, a dashed line for the limit, and the y scale from max(limit, highest bar).
   - Both have `role="img"` with an `aria-label` summary.
   - *Alternative:* adding ngx-echarts. Rejected: it is about 300 kB more for two simple charts, and its theming doesn't follow Material tokens.

4. **Statistics route** `/stats`, lazy-loaded `StatsPage`, with the header back button like Settings.
   - The home header becomes `[stats] [gear]`, aligned to the end, both 48px.
   - The period offset is a signal (0 = current). The next-period arrow is disabled at 0.

5. **Month sheet** `features/home/month-sheet`, opened from the week label, which becomes a `<button>` with a calendar icon.
   - Input: the chosen day and today.
   - Output: the picked `DateKey`, or nothing.
   - Day states come from a shared helper pulled out of `WeekStrip`, `dayStates(days, …)`, so the week and the month cannot drift apart.
   - Swiping uses `appSwipe` with the same resistance toward the future as the week strip.
   - On a pick, `HomePage` sets the chosen day, and the week strip derives its Monday from the chosen day (it keeps its own offset otherwise).

## Risks / Trade-offs

- **Too many records for a large range.** Mitigation: only two periods are loaded at a time, through an indexed query.
- **Limits for past days use the current income and share**, the same rule as the week strip, so old bars move if the income changes. → This matches the existing week-overview requirement. The screen notes it in a small hint.
- **Two icons in the header crowd small phones.** → 48px each with an 8px gap; checked at 320px wide.
- **Style budget (6 kB per component).** → The charts keep their styles minimal; colours come from CSS variables.

## Migration Plan

- No stored-data change: no Dexie version, no new fields, no writes.
- The previous version's data is read as-is.
- Rollback is just deploying the previous build.
