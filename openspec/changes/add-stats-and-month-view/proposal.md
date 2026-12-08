# Proposal

## Why

The app shows today and one week at a time, but there is no way to see where the money went over a month or to look at a whole month of good and bad days at once. The user wants a statistics screen, opened from an icon on the home screen, and a month calendar opened by tapping the week strip itself instead of a day.

## What Changes

- **Statistics icon.** The home screen header gets a statistics icon next to the Settings gear. It opens a new Statistics screen.
- **Statistics screen.** It shows one budget period (payday to the day before the next payday), starting on the current one, with arrows to earlier periods. It has three parts:
  - **Totals:**
    - spent in the period;
    - average per day so far;
    - comparison with the same number of days of the previous period.
  - **By category:**
    - a donut chart and a list of categories with amount and share of the total, largest first;
    - Frozen records are left out.
  - **By day:**
    - a bar for each day's budget spending, with the daily limit as a line;
    - days over their limit are red.
- **Month calendar.** Tapping the week strip's label (now shown with a calendar icon) opens a sheet with the whole calendar month:
  - day colours as in the week strip;
  - arrows and swipe to change months, never past the current month;
  - tapping a day up to today chooses it for the home list, moves the week strip to that week and closes the sheet.

## Capabilities

### New Capabilities

- `spending-stats`: the Statistics screen and its totals, category breakdown and daily bars.

### Modified Capabilities

- `week-overview`: tapping the strip's label opens a month calendar sheet that can choose a day.

## Impact

- Frontend only; no backend changes.
- **No stored data changes.** Everything is worked out from existing expenses, categories and settings. No new Dexie version, no new fields, no writes.
- **Code:**
  - a new `/stats` route and `StatsPage`;
  - pure functions for totals, category shares and per-day bars;
  - small SVG donut and bar charts, with no chart library;
  - a month calendar sheet;
  - the week strip label becomes a button;
  - the home header gets a second icon.
- Tests cover every calculation: period edges, a short month, no expenses, no daily share, deleted and frozen records. Component specs cover the screen and the sheet.
