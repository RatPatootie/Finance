# Spec Delta

## Purpose

Lets the user take their expenses out of the app as an Excel file for a chosen period, to analyse, share or keep.

## ADDED Requirements

### Requirement: Choosing what to export
The Data page SHALL have an "Export to Excel" control that asks for a period: the current budget period, the previous budget period, a calendar month that has expenses, or all time. Budget periods SHALL follow the payday rules.

#### Scenario: Period choices
- **GIVEN** the payday is 25, today is 2026-12-09, and there are expenses in October, November and December 2026
- **WHEN** the user taps "Export to Excel"
- **THEN** the choices are "This period (25 Nov – 24 Dec)", "Previous period (25 Oct – 24 Nov)", December 2026, November 2026, October 2026 and "All time"

#### Scenario: Nothing to export
- **GIVEN** there are no expenses
- **WHEN** the user opens the Data page
- **THEN** "Export to Excel" is disabled with the note "No expenses yet"

### Requirement: Spreadsheet contents
The exported file SHALL be an .xlsx workbook with the sheets Expenses, By category and By day. Amounts SHALL be numbers in hryvnias with two decimals, and dates SHALL be real dates by Kyiv time. Deleted records SHALL be left out. Frozen and Return records SHALL appear in Expenses with their type, and SHALL be left out of the budget columns.

#### Scenario: Expenses sheet
- **GIVEN** in the period: 85,50 ₴ "Food" on 2026-12-01, 8 000,00 ₴ "Rent" (not in the daily budget) on 2026-12-02, and a deleted 10,00 ₴ "Fun"
- **WHEN** the user exports the period
- **THEN** Expenses has 2 rows, sorted by date: (2026-12-01, Food, 85.50, Expense, Yes) and (2026-12-02, Rent, 8000.00, Expense, No)

#### Scenario: Frozen and Return
- **GIVEN** 1 000,00 ₴ saved under the Frozen category "Vacation" and 200,00 ₴ returned from it
- **WHEN** the user exports
- **THEN** Expenses lists them as "Frozen" 1000.00 and "Return" 200.00, and By category lists "Vacation" under Frozen, apart from spending

#### Scenario: By category
- **GIVEN** budget spending of 300 ₴ "Food" and 100 ₴ "Fun"
- **WHEN** the user exports
- **THEN** By category lists Food 300.00 (75%) then Fun 100.00 (25%), with a total row of 400.00

#### Scenario: By day
- **GIVEN** the period 2026-11-25 to 2026-12-24 with a daily limit of 400,00 ₴
- **WHEN** the user exports it
- **THEN** By day has 30 rows, one per day including days with no spending (0.00), each with its budget spending, all spending and the limit

#### Scenario: Daily limit not set
- **GIVEN** the daily share is not set
- **WHEN** the user exports
- **THEN** the limit column is empty and the rest of the file is filled

#### Scenario: Category renamed or deleted
- **GIVEN** an expense whose category was later removed and moved to "Other"
- **WHEN** the user exports
- **THEN** the row shows the category it belongs to now

#### Scenario: Period on the last day of a short month
- **GIVEN** the payday is 31 and today is 2027-02-28
- **WHEN** the user exports "This period"
- **THEN** the file covers 2027-02-28 to 2027-03-30

### Requirement: Saving the file
The file SHALL be named after the period (for example "finance-2026-11-25_2026-12-24.xlsx") and offered through the system share sheet, or downloaded if file sharing is not supported. Export SHALL work offline, and dismissing the share sheet SHALL NOT be an error.

#### Scenario: Share on iPhone
- **WHEN** the user exports "This period"
- **THEN** the share sheet opens with "finance-2026-11-25_2026-12-24.xlsx"

#### Scenario: All time name
- **GIVEN** the first expense is on 2026-11-20 and today is 2026-12-09
- **WHEN** the user exports "All time"
- **THEN** the file is named "finance-2026-11-20_2026-12-09.xlsx"

#### Scenario: Offline
- **GIVEN** the app was opened online since install, and the device is now offline
- **WHEN** the user exports
- **THEN** the file is created and offered

#### Scenario: Export fails
- **GIVEN** the Excel library cannot be loaded
- **WHEN** the user exports
- **THEN** an error message is shown and nothing else changes
