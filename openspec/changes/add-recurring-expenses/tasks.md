# Tasks

## 1. Data

- [ ] 1.1 Add the `RecurringPayment` model, the optional `recurringId` on `Expense`, and the next Dexie version with the `recurring` table. Verify with a spec that opens a database written by the previous version, upgrades it, and checks the rows are unchanged and the new table is empty.
- [ ] 1.2 Add `RecurringRepository` (add, update, pause, resume, remove; validation of name 1–24, amount ≥ 1 kopeck, day 1–31, months; soft delete; `nextTimestamp`). Verify with unit tests for the validation and for resume setting `activeFrom` to today.

## 2. Due-date logic

- [ ] 2.1 Add the pure `occurrences(payment, today)`. Verify with unit tests for due today, not yet due, missed months, day 31 in February, day 30 on 2028-02-29, the end month, paused, resumed, and a start month in the future.
- [ ] 2.2 Add `occurrenceId(paymentId, date)` (UUID v5). Verify with unit tests that it is stable, a valid UUID, and different per date and per payment.
- [ ] 2.3 Add `nextDate(payment, today)` and `monthlyTotal(payments)`. Verify with unit tests, including paused payments being left out.

## 3. Generator

- [ ] 3.1 Add `RecurringGenerator.run()`: `bulkGet` the ids, add only the missing ones in one transaction, and return the count. Verify with specs for "Due today", "Opened twice", "Missed while closed", "Deleted occurrence stays deleted", "Edited occurrence stays edited" and "Price rise".
- [ ] 3.2 Run it on app start and on return to the foreground, with a single-run guard and the toast. Verify with specs that the toast text is correct for 1 and for 2, and that there is no toast for 0.
- [ ] 3.3 Move payments when a category is removed. Verify with a spec for "Category removed".
- [ ] 3.4 Check that added expenses count in the budget by category. Verify with a spec for "Rent left out of the daily budget", using the existing budget service.

## 4. UI

- [ ] 4.1 Add the Budget page row with a count, and the Recurring list page (next date, paused marker, monthly total). Verify with specs for "Add rent" and "Paused payment".
- [ ] 4.2 Add the payment sheet (Normal categories only, amount rules, the "will add N past payments" note). Verify with specs for "Frozen categories are not offered" and "Invalid amount".
- [ ] 4.3 Check it in the dev preview at 375px, in light and dark themes, with the app working offline. Verify with screenshots in the PR.

## 5. Sync (only if add-client-sync is already implemented)

- [ ] 5.1 Register `recurring` in the outbox hooks and the push and pull mapping, and add the server table or `Extra` handling. Verify with a spec that a payment added on one device appears on the other, and that occurrences are not duplicated.

## 6. Integration

- [ ] 6.1 Run `ng test` and `ng build`. Verify that both pass.
