# Proposal

## Why

Amounts and categories alone don't say what a payment was. A month later "Shopping 1 240 ₴" is a mystery, and there is no way to find "that pharmacy purchase in October". The app only lists a chosen day; there is no search.

## What Changes

- **A note on an expense:** an optional short note (up to 100 characters) in the expense editor. Quick entry stays 2–3 taps; the note is added later, by tapping the expense.
- The note is shown under the expense in the day lists.
- **The History screen** opens from a search icon in the home header. It has:
  - a search field that matches the note and the category name, ignoring case and apostrophe variants;
  - filters: category (several can be chosen) and period (this budget period, the previous one, a month, all time);
  - results grouped by day, newest first, with a total of what is found;
  - tapping a result opens the same editor as today's list.
- Deleted expenses are never shown. Frozen and Return records are shown with their type and left out of the spending total.

## Capabilities

### New Capabilities

- `expense-history`: searching and filtering all expenses.

### Modified Capabilities

- `expense-entry`: the expense record gains an optional note, and the editor can set it.

## Impact

- Frontend only; no backend changes. If sync is in, the server keeps the note through its `Extra` column with no server change.
- Stored user data: an optional, **unindexed** `note` field on expenses, so there is **no new Dexie version**. Old expenses have no note and read unchanged. Nothing is renamed or removed.
- Code:
  - `Expense.note?`;
  - the edit sheet;
  - the day-list rows;
  - `core/history/search.ts` (pure filtering);
  - a `history` route and page;
  - a home header icon.
- Performance: search runs in memory over the non-deleted expenses, a few thousand at most, so no index is needed.
