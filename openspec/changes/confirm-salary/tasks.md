# Tasks

## 1. Data

- [ ] 1.1 Add the `Salary` model, the optional `salaryRemindDaily` and `confirmedSalaryFrom` fields, and the next Dexie version with `salaries` and an `.upgrade()` that sets `confirmedSalaryFrom` = tomorrow (Kyiv) on an existing settings row. Verify with a spec that writes version-2 data (with and without a settings row, and with old fields), upgrades it, and checks that every field is unchanged, the new field is set, and the salaries table is empty.
- [ ] 1.2 Set `confirmedSalaryFrom` when the settings row is first created, in the settings repository save. Verify with a spec for "Fresh install".
- [ ] 1.3 Add `SalaryRepository` (add, update amount, soft remove, live list; amount ≥ 1 kopeck; `nextTimestamp`). Verify with unit tests.

## 2. Calculations

- [ ] 2.1 Add `scheduledPayday` and `pendingPayday` to `core/budget/salary.ts`. Verify with unit tests: before the payday, on it, early-added, late, never added until the next payday, payday 31 in February, and paydays before `confirmedSalaryFrom` never pending.
- [ ] 2.2 Add `periodStartWithSalaries` and `periodEndWithSalaries`. Verify with unit tests for every scenario of "Budget period" and "A late salary keeps the period running".
- [ ] 2.3 Change the balance income rule (automatic before `confirmedSalaryFrom`, salary records after, same-day rule against `balanceSetAt`). Verify with unit tests for every scenario of "Current balance" and "Paydays before confirming started".
- [ ] 2.4 Pass salaries into `computeBudget`, `budgetWalk`, `periodRange` and the card period. Verify with a property test that, with `confirmedSalaryFrom` missing, the results equal the current functions on 500 random data sets, and with a spec for "Early salary restarts the carry-over".

## 3. Prompt

- [ ] 3.1 Add the `SalaryPromptSheet` and the home trigger (after unlock and budget load, once per day, the reminder rule, state in `localStorage`). Verify with specs for "Payday", "Before payday", "Salary already added early", "Every day", "Not twice a day", "Once" and "App not opened on payday".
- [ ] 3.2 Add with a pre-filled, editable `AmountSheet`, and a toast with Undo. Verify with specs for "On time", "Different amount", "Late", "Undo", "Zero amount" and "No income set".

## 4. Budget page

- [ ] 4.1 Add the "Salary reminder" row (Every day / Once, default Every day). Verify with a spec that it reads "Every day" for old settings without the field.
- [ ] 4.2 Add the "Salary arrived early" / "Add salary" row. Verify with specs for "Two days early", "Already added" and "Late from Settings".
- [ ] 4.3 Add the "Last salary" row with edit and remove, and update the payday hint text. Verify with specs for "Fix the amount", "Remove by mistake" and "Payday sets the period".

## 5. Card

- [ ] 5.1 Make the card back use the salary-aware period and show "Payday was N days ago". Verify with specs for "Under pace", "Payday today", "Salary early" and "Salary late".

## 6. Integration

- [ ] 6.1 Check it in the dev preview with the clock mocked to 23, 25 and 27 December: the prompt, an early add, a late add, the card, and Statistics periods. Verify with screenshots in the PR.
- [ ] 6.2 Run `ng test` and `ng build`. Verify that both pass.

## Workflow follow-up

- If `add-client-sync` is already implemented, add the `salaries` table and the new settings fields to sync (outbox hooks, push and pull mapping) before archiving.
