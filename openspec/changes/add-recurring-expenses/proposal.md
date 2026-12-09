# Proposal

## Why

Rent, utilities, the phone plan and subscriptions are paid every month for the same amount. Today the user has to remember to type each one, and a forgotten one makes the balance and the budget wrong.

## What Changes

- **Budget page → "Recurring payments"** opens a list of recurring payments. Each has a name, an amount, a Normal category and a day of the month, plus an optional start and end month, and it can be paused.
- When the app opens (and when it returns to the foreground), it **adds every payment that is due**:
  - an expense dated on the payment's day; a day past the end of a short month falls on the month's last day;
  - including days missed while the app was closed;
  - never a future day.
  - A toast says what was added: "Added 2 recurring payments".
- Added expenses are normal expenses. The user can edit or delete them, and the app never re-adds one the user deleted.
- Editing a payment changes only future occurrences. Removing a payment keeps the expenses already added.
- Whether a payment counts in the daily budget follows its category's setting, e.g. "Rent", which does not count.
- The list shows the next date of each payment and the monthly total.

## Capabilities

### New Capabilities

- `recurring-expenses`: defining monthly payments and adding them as expenses when they are due.

### Modified Capabilities

None. Added expenses follow the existing expense, budget and category rules unchanged.

## Impact

- Frontend only; no backend changes in this change.
- Stored user data, all additive:
  - a **new Dexie table `recurring`**, using the next free schema version (3 or 4, depending on whether `add-client-sync` lands first), with no upgrade callback;
  - expenses created by a payment get an optional, unindexed `recurringId` field.
  - Existing rows are untouched.
- Sync: if `add-client-sync` is already in, register the `recurring` table with the sync engine and the outbox hooks. The server needs a `Recurring` table (a small follow-up to the sync API, or kept in `Extra` until then).
- Code:
  - `core/recurring/` (pure due-date logic and a generator service);
  - a repository;
  - a `settings/budget/recurring` page and sheet;
  - an app start and foreground hook.
