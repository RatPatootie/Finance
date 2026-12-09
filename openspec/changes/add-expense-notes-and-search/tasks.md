# Tasks

## 1. Note

- [ ] 1.1 Add `note?: string` to `Expense`, and the note handling in `ExpenseRepository.update` (trim, ≤ 100, empty → no property). Verify with unit tests for "Add a note", "Clear a note" and a 100 / 101 character limit.
- [ ] 1.2 Add a note field to `EditExpenseSheet`. Verify with sheet specs for "Add a note", "Clear a note", "Note too long" and "Cancel" leaving the note unchanged.
- [ ] 1.3 Show the note under the expense in the today and chosen-day lists, ellipsised to one line. Verify with a list spec.
- [ ] 1.4 Add a spec that opens expenses written by the previous version (no `note` key), edits one without typing a note, and checks that no `note` key was added.

## 2. Search core

- [ ] 2.1 Add `core/history/search.ts` (`normalize`, `matches`, `filterExpenses`, `groupByDay`, `totalOf`). Verify with unit tests for every scenario of "Searching expenses", "Filtering by category and period" and "Total of what is shown".

## 3. History screen

- [ ] 3.1 Add the `history` route and page: search field (debounced), category and period filters, day groups, total, and empty and no-results states. Verify with page specs for "Open History", "Empty", "Two categories", "All time" and "Removed category".
- [ ] 3.2 Open the editor from a result and refresh afterwards, keeping the filters. Verify with specs for "Fix a note from History" and "Delete from History".
- [ ] 3.3 Add the search icon to the home header. Verify by updating the home page spec, and by checking the header at 375 px in light and dark themes, with screenshots in the PR.

## 4. Integration

- [ ] 4.1 Run `ng test` and `ng build`. Verify that both pass and that the History page is a lazy chunk.
