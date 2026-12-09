# Proposal

## Why

The user wants to look at their spending in Excel or Numbers: to sum it differently, share it, or keep a yearly record. The app's statistics screen shows one budget period at a time and cannot be taken out of the app.

## What Changes

- **Data page → "Export to Excel"** opens a sheet to choose the period:
  - the current budget period;
  - the previous budget period;
  - a calendar month (picked from a list of months that have expenses);
  - all time.
- The app creates an `.xlsx` file with three sheets:
  - **Expenses**: one row per non-deleted record in the period, sorted by date, with date, category, amount in hryvnias, type (Expense, Frozen, Return) and whether it counts in the daily budget;
  - **By category**: the total and share per category, largest first, Frozen records listed apart;
  - **By day**: for every day in the period, budget spending, all spending and the daily limit.
- The file is offered through the iOS share sheet ("Save to Files", Mail, Numbers…), or downloaded where file sharing is not supported.
- It works offline. The Excel library loads only when the user exports.

## Capabilities

### New Capabilities

- `data-export`: exporting expenses to a spreadsheet file.

### Modified Capabilities

None. The Data page from `add-storage-persistence` gets a new row, which is described in `data-export`.

## Impact

- Frontend only; no backend changes.
- Stored user data: only read. No schema change.
- Dependency: SheetJS Community Edition, installed from the official SheetJS CDN tarball (`xlsx-0.20.x`). The npm registry copy (0.18.5) is outdated and has known vulnerabilities. It is lazy-loaded (about 400 KB raw, out of the main bundle) and cached by the service worker for offline use.
- Code:
  - `core/export/export-rows.ts` (pure row building, reusing `core/stats` and `core/budget`);
  - an export service;
  - a period sheet;
  - a row on the Data page.
- Depends on `add-storage-persistence` for the Data page.
