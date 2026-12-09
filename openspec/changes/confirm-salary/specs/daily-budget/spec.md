# Spec Delta

## MODIFIED Requirements

### Requirement: Current balance
The current balance SHALL be the last saved balance, plus every salary added after it and the automatic income of earlier paydays, minus every counted expense. A salary or an expense SHALL be counted when it is not deleted and dated after the balance day, or dated that day and recorded after the balance was saved. Records in Frozen categories (freezes and returns) SHALL NOT be expenses and never change the balance. The balance MAY be negative.

#### Scenario: Expenses after setting the balance are subtracted
- **GIVEN** the balance was saved as 12 000,00 ₴ on 2026-11-24 at 09:00 Kyiv
- **WHEN** an expense of 300,00 ₴ dated 2026-11-24 is saved at 13:00
- **THEN** the balance is 11 700,00 ₴

#### Scenario: Expenses already in the saved balance are not subtracted
- **GIVEN** an expense of 85,00 ₴ dated 2026-11-24 was recorded at 08:00
- **WHEN** the balance is saved as 12 000,00 ₴ at 09:00 the same day
- **THEN** the balance is 12 000,00 ₴

#### Scenario: Backdated expense before the balance day is ignored
- **GIVEN** the balance was saved on 2026-11-24
- **WHEN** an expense dated 2026-11-20 is saved
- **THEN** the balance does not change

#### Scenario: Backdated expense after the balance day is subtracted
- **GIVEN** the balance was saved as 12 000,00 ₴ on 2026-11-20 and today is 2026-11-24
- **WHEN** an expense of 100,00 ₴ dated 2026-11-22 is saved
- **THEN** the balance is 11 900,00 ₴

#### Scenario: Editing and deleting change the balance
- **GIVEN** a counted expense of 300,00 ₴ and a balance of 11 700,00 ₴
- **WHEN** the expense is changed to 200,00 ₴
- **THEN** the balance is 11 800,00 ₴
- **AND WHEN** the expense is then deleted
- **THEN** the balance is 12 000,00 ₴

#### Scenario: Payday no longer adds income by itself
- **GIVEN** salaries need confirming, the balance was saved as 10 000,00 ₴ on 2026-12-24, the monthly income is 30 000,00 ₴ and the payday is 25
- **WHEN** it becomes 2026-12-25 in Kyiv and no salary has been added
- **THEN** the balance is still 10 000,00 ₴

#### Scenario: Added salary raises the balance
- **GIVEN** the balance was saved as 10 000,00 ₴ on 2026-12-24
- **WHEN** a salary of 30 000,00 ₴ is added on 2026-12-25
- **THEN** the balance is 40 000,00 ₴

#### Scenario: Salary before the balance was saved is already included
- **GIVEN** a salary was added on 2026-12-25 at 09:00
- **WHEN** the balance is saved as 41 000,00 ₴ at 10:00 the same day
- **THEN** the balance is 41 000,00 ₴

#### Scenario: Income arrives on payday
- **GIVEN** the balance was saved as 10 000,00 ₴ on 2026-11-20, the payday is 25, the monthly income is 30 000,00 ₴, and the app was updated on 2026-12-01
- **WHEN** the balance is shown on 2026-12-01
- **THEN** it is 40 000,00 ₴, because the 25 November payday came before the update

#### Scenario: Payday beyond the end of a short month
- **GIVEN** the payday is 31, the balance was saved on 2027-02-10, and salaries need confirming from 2027-03-01
- **WHEN** it becomes 2027-02-28 in Kyiv
- **THEN** the monthly income is added that day automatically

#### Scenario: Income on the day the balance was saved is already included
- **GIVEN** the payday is 24, the balance was saved on 2026-11-24, and that payday came before the update
- **WHEN** the balance is shown that day
- **THEN** no income is added on top of the saved balance

#### Scenario: Freezing does not change the balance
- **GIVEN** the balance is 12 000,00 ₴
- **WHEN** the user freezes 2 000,00 ₴ into "Vacation"
- **THEN** the balance is still 12 000,00 ₴

### Requirement: Budget period
The budget SHALL run in periods that start on the day the salary for a scheduled payday is added, whether before, on or after that payday. A period SHALL end on the day before the next one starts, and the current period SHALL be expected to end on the day before the next scheduled payday. A payday past the end of a short month SHALL fall on that month’s last day.

#### Scenario: Period across two months
- **GIVEN** the payday is 25 and the salary for 25 November was added on 2026-11-25
- **WHEN** today is 2026-12-03
- **THEN** the period is 2026-11-25 to 2026-12-24

#### Scenario: Default period is the calendar month
- **GIVEN** the payday is 1 and the salary for 1 November was added on 2026-11-01
- **WHEN** today is 2026-11-24
- **THEN** the period is 2026-11-01 to 2026-11-30

#### Scenario: Salary early
- **GIVEN** the payday is 25 and the salary for 25 December was added on 2026-12-23
- **WHEN** today is 2026-12-23
- **THEN** the previous period ended on 2026-12-22 and a new period started on 2026-12-23, expected to end on 2027-01-24

#### Scenario: Reset day in a short month
- **GIVEN** the payday is 31 and the salary for February is added on 2027-02-28
- **WHEN** today is 2027-02-28
- **THEN** a new period starts that day

## ADDED Requirements

### Requirement: A late salary keeps the period running
While a scheduled payday has no salary added, the previous period SHALL keep running. It SHALL end when that salary is added, or when the next scheduled payday comes, which then starts a period on its own.

#### Scenario: Salary late
- **GIVEN** the payday is 25, the previous period started on 2026-11-25, and today is 2026-12-26 with no salary added for 25 December
- **WHEN** the period is worked out
- **THEN** the period that started on 2026-11-25 is still running

#### Scenario: Late salary arrives
- **GIVEN** that period is still running on 2026-12-27
- **WHEN** the salary for 25 December is added on 2026-12-27
- **THEN** the old period ends on 2026-12-26 and a new one starts on 2026-12-27

#### Scenario: Salary never added
- **GIVEN** the payday is 25 and no salary was added for 25 December
- **WHEN** it becomes 2027-01-25 and no salary has been added for 25 January either
- **THEN** a new period starts on 2027-01-25

### Requirement: Paydays before confirming started
For paydays before the day salaries need confirming, the monthly income SHALL be added to the balance automatically on the payday, and the period SHALL start on the payday, exactly as before. The day salaries need confirming SHALL be the day after the app was first opened with this version.

#### Scenario: Update day
- **GIVEN** the payday is 25 and the app is first opened with this version on 2026-12-25
- **WHEN** the balance is shown that day
- **THEN** the income for 25 December is added automatically, and the first salary prompt comes on 25 January

#### Scenario: Fresh install
- **GIVEN** a new user installs the app on 2026-12-10
- **WHEN** the payday 25 December comes
- **THEN** the salary prompt is shown and no income is added until the user adds it
