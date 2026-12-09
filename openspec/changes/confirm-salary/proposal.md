# Proposal

## Why

The app adds the monthly income to the balance by itself on the payday, and starts a new budget period that day. Real salary does not keep to the calendar: it comes a few days early (before a weekend or holiday) or late, and sometimes in a different amount. Then the balance is wrong for days, and the period and carry-over restart on the wrong day.

## What Changes

- **Salary is added when the user confirms it**, not automatically.
  - On the payday (and after it, if the salary is not added yet) the home screen shows a **salary prompt**: "Payday — did your salary arrive?"
  - **"Add"** opens the amount keypad, pre-filled with the monthly income and editable (for a bonus or a partial payment), and adds that amount to the balance on the day it was received.
  - **"Not yet"** closes the prompt.
- **Reminder setting** (Budget page, "Salary reminder"):
  - **Every day:** after "Not yet" the prompt comes back each day until the salary is added;
  - **Once:** the prompt is shown only on the first day.
  - The default is Every day.
- **"Salary arrived early"** (Budget page) adds the upcoming payday's salary now. That payday then shows no prompt.
- **The budget period follows the real salary day.**
  - A new period (with the carry-over reset and "days to payday" on the card) starts on the day the salary is added: early, on time or late.
  - While the salary is late, the old period continues, and the card says the payday has passed.
  - If a payday's salary is never added, the next scheduled payday starts a period as usual, so the app never gets stuck.
- **"Last salary"** (Budget page) shows the amount and date of the last salary, with edit and remove, to fix a mistake.
- **Existing users:** paydays before the update keep their automatic income, so the balance does not jump at the update. Confirmation applies from the first payday after the update.

## Capabilities

### New Capabilities

- `salary-income`: the salary prompt, adding the salary (on time, early or late), the reminder setting, and correcting the last salary.

### Modified Capabilities

- `daily-budget`:
  - **Current balance**: income comes from added salaries instead of being added automatically on each payday (except paydays before the update);
  - **Budget period**: a period starts on the day the salary is added.
- `budget-settings`: **Budget restarts on payday**: the carry-over restarts on the salary day; the payday hint says so.
- `budget-card`: **Pay period on the back**: it counts from the last salary day, and shows when the salary is late.

## Impact

- Frontend only; no backend changes. When sync is in, the new table must be registered (`add-client-sync`).
- Stored user data, all additive:
  - a **new Dexie table `salaries`** (id, amount, date received, the payday it belongs to, timestamps, deleted flag), using the next free schema version (it may conflict with `add-client-sync` and `add-recurring-expenses`; whichever comes later takes the next number);
  - **two new optional fields** on the settings row: `salaryRemindDaily` and `confirmedSalaryFrom` (the first day when salaries need confirming).
  - The upgrade callback sets `confirmedSalaryFrom` to the day after the upgrade, so paydays up to and including the upgrade day keep their automatic income.
  - No existing field changes meaning, and nothing is removed.
- Code:
  - `core/budget/budget.ts`: balance income, `periodStart` and `periodEnd` taking salary records into account;
  - a salary repository;
  - the home prompt sheet;
  - the Budget settings rows;
  - the budget card back.
- The statistics screen (`add-stats-and-month-view`) uses the same period functions, so its periods follow the real salary day too, with no separate change.
