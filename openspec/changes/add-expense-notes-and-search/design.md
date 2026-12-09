# Design

## Context

- `Expense` is in `core/db/models.ts`. The editor is `features/expense-entry/edit-expense.sheet.*`, and the day list rows are in `today-list.*` and the home chosen-day list.
- Expenses are indexed by `id, date, updatedAt, [isDeleted+date]`. Adding an unindexed field needs no Dexie version.
- `periodRange` in `core/stats` gives budget periods.

## Goals / Non-Goals

**Goals:** a note without slowing quick entry; instant search on device.

**Non-Goals:**
- a note field on the quick entry screen;
- full-text indexing;
- searching amounts ("> 500") — maybe later;
- tags.

## Decisions

1. **The field:** `note?: string`, trimmed, at most 100 characters. An empty value deletes the property (`undefined`), so old and new "no note" look the same.
2. **Search (`core/history/search.ts`):**
   - `normalize(s)`: `toLocaleLowerCase('uk')`, `ё→е`, remove `'`, `’` and `ʼ`, and collapse spaces.
   - A record matches when every query word is a substring of `normalize(note + ' ' + categoryName)`.
   - Filters: category ids, then a `DateRange`.
   - Pure and unit-tested.
3. **Loading:**
   - The page loads the non-deleted expenses in the chosen range with `[isDeleted+date]` `between`, or all of them for "All time".
   - It filters in memory with `computed` signals, and the search input is debounced by 150 ms.
   - Few thousand records means well under 10 ms.
4. **List:** grouped by `date`, newest first, using a virtual scroll (`cdk-virtual-scroll-viewport`) only if "All time" exceeds about 500 rows. Otherwise a plain list keeps it simple.
5. **Editing:**
   - Reuse `EditExpenseSheet`; after it closes, re-query.
   - The sheet gets a note `textarea` with `maxlength=100` and `enterkeyhint=done`.
   - `ExpenseRepository.update` accepts `note`.
6. **Header icon:** a search icon in the home header next to Statistics and Settings, linking to `/history`.

## Risks / Trade-offs

- [The header gets crowded with three icons] → each is an icon with an aria-label, checked at 375 px.
- [A note could hold sensitive text] → it stays on the device (and on the user's own server copy when syncing), like the rest of the data.

## Migration Plan

- The `note` field is optional and unindexed, so there is no Dexie version.
- A spec opens expenses written by the previous version (no `note` key), lists and edits them, and checks that no `note` key is added unless the user types one.
- Rollback: older builds ignore the extra field; it stays in the row and comes back on re-deploy.
