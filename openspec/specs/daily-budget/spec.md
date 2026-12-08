# daily-budget Specification

## Purpose

Tells the user how much money they have and how much they can still spend today so the money lasts until the end of the month, with a colour that shows at a glance whether they are on track.

## Requirements

### Requirement: Current balance
The current balance SHALL be the last saved balance, plus the monthly income for each payday after the day it was saved up to and including today, minus every counted expense. An expense SHALL be counted when it is not deleted and dated after the balance day, or dated that day and recorded after the balance was saved. Records in Frozen categories (freezes and returns) SHALL NOT be expenses and never change the balance. The balance MAY be negative.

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

#### Scenario: Income arrives on payday
- **GIVEN** the balance was saved as 10 000,00 ₴ on 2026-11-24, the monthly income is 30 000,00 ₴ and the payday is 25
- **WHEN** it becomes 2026-11-25 in Kyiv
- **THEN** the balance is 40 000,00 ₴

#### Scenario: Income on the day the balance was saved is already included
- **GIVEN** the payday is 24 and the balance was saved on 2026-11-24
- **WHEN** the balance is shown that day
- **THEN** no income is added on top of the saved balance

#### Scenario: Payday beyond the end of a short month
- **GIVEN** the payday is 31 and the balance was saved on 2027-02-10
- **WHEN** it becomes 2027-02-28 in Kyiv
- **THEN** the monthly income is added that day

#### Scenario: Freezing does not change the balance
- **GIVEN** the balance is 12 000,00 ₴
- **WHEN** the user freezes 2 000,00 ₴ into "Vacation"
- **THEN** the balance is still 12 000,00 ₴

### Requirement: Left for today
"Left for today" SHALL be today's available amount minus today's budget spending. On the first day of a period the available amount is just that day's limit. It SHALL be negative when more was spent than was available.

#### Scenario: Within the limit
- **GIVEN** it is the first day of the period and the daily limit is 400,00 ₴
- **WHEN** the user spends 150,00 ₴ today
- **THEN** left for today is 250,00 ₴

#### Scenario: Over the limit
- **GIVEN** it is the first day of the period and the daily limit is 400,00 ₴
- **WHEN** the user spends 520,00 ₴ today
- **THEN** left for today is −120,00 ₴

#### Scenario: Spending before the balance was set still counts
- **GIVEN** an expense of 100,00 ₴ was saved today before the balance was entered
- **WHEN** left for today is worked out
- **THEN** that 100,00 ₴ is included in today's spending

#### Scenario: Freezing is not spending
- **WHEN** the user freezes 2 000,00 ₴ today
- **THEN** left for today does not change

### Requirement: Spending status
The status SHALL be red when today's available amount is 0 or less, or left for today is below zero. Otherwise it SHALL be yellow when today's budget spending is at least 80 % of the available amount, and green below that.

#### Scenario: Green below 80 %
- **GIVEN** today's available amount is 1 000,00 ₴
- **WHEN** today's spending is 799,99 ₴
- **THEN** the status is green

#### Scenario: Yellow from 80 % up to the limit
- **GIVEN** today's available amount is 1 000,00 ₴
- **WHEN** today's spending is 800,00 ₴ or 1 000,00 ₴
- **THEN** the status is yellow

#### Scenario: Red over the limit
- **GIVEN** today's available amount is 1 000,00 ₴
- **WHEN** today's spending is 1 000,01 ₴
- **THEN** the status is red

#### Scenario: Red with no free money
- **GIVEN** today's available amount is 0,00 ₴ or below because of earlier overspending
- **WHEN** today's spending is 0,00 ₴
- **THEN** the status is red

### Requirement: Daily limit from income
The daily limit SHALL be the monthly income times the daily share x % divided by the number of days in the current Kyiv month, rounded down to whole kopecks. The balance and frozen money SHALL NOT change it. When no daily share is set, there SHALL be no daily limit. Spending during the day SHALL NOT change the limit.

#### Scenario: Thirty-day month
- **GIVEN** the monthly income is 30 000,00 ₴, the daily share is 40 % and today is 2026-11-24
- **WHEN** the daily limit is worked out
- **THEN** it is 400,00 ₴

#### Scenario: Thirty-one-day month
- **GIVEN** the same income and share and today is 2026-12-05
- **WHEN** the daily limit is worked out
- **THEN** it is 387,09 ₴

#### Scenario: February
- **GIVEN** the same income and share and today is 2027-02-10
- **WHEN** the daily limit is worked out
- **THEN** it is 428,57 ₴

#### Scenario: Spending today does not shrink today's limit
- **GIVEN** the daily limit is 400,00 ₴
- **WHEN** the user saves an expense of 300,00 ₴ for today
- **THEN** the daily limit is still 400,00 ₴

#### Scenario: Balance and frozen money do not matter
- **GIVEN** the daily limit is 400,00 ₴
- **WHEN** the balance becomes negative or 2 000,00 ₴ is frozen
- **THEN** the daily limit is still 400,00 ₴

#### Scenario: No daily share set
- **GIVEN** the daily share has never been set
- **WHEN** the home screen is shown
- **THEN** no daily limit is worked out

#### Scenario: No income
- **GIVEN** the monthly income is 0 and the daily share is 40 %
- **WHEN** the daily limit is worked out
- **THEN** it is 0,00 ₴

### Requirement: Budget period
The budget SHALL run in periods from payday to payday. A period SHALL start on the payday of a month and end on the day before the next payday. A payday past the end of a short month SHALL fall on that month's last day.

#### Scenario: Default period is the calendar month
- **GIVEN** the payday is 1
- **WHEN** today is 2026-11-24
- **THEN** the period is 2026-11-01 to 2026-11-30

#### Scenario: Period across two months
- **GIVEN** the payday is 25
- **WHEN** today is 2026-12-03
- **THEN** the period is 2026-11-25 to 2026-12-24

#### Scenario: Reset day in a short month
- **GIVEN** the payday is 31
- **WHEN** today is 2027-02-28
- **THEN** a new period starts that day

### Requirement: Budget spending
Budget spending SHALL be every non-deleted expense outside Frozen categories whose category counts in the daily budget. Expenses in categories that don't count SHALL still reduce the balance.

#### Scenario: Category left out of the daily budget
- **GIVEN** "Rent" does not count in the daily budget
- **WHEN** the user saves 8 000,00 ₴ in "Rent" today
- **THEN** the balance drops by 8 000,00 ₴ and left for today does not change

### Requirement: Carry-over within the period
Today's available amount SHALL be the sum of the daily limits from the period start through today, minus the budget spending in the period before today. Unspent money and overspending SHALL both carry forward, and SHALL start again on the next period's first day.

#### Scenario: Savings carry forward
- **GIVEN** the daily limit is 400,00 ₴, the period started yesterday and 100,00 ₴ was spent yesterday
- **WHEN** today starts
- **THEN** today's available amount is 700,00 ₴

#### Scenario: A big expense makes tomorrow negative
- **GIVEN** the daily limit is 400,00 ₴ and the period started today
- **WHEN** the user spends 1 000,00 ₴ today
- **THEN** left for today is −600,00 ₴
- **AND** tomorrow's available amount is −200,00 ₴

#### Scenario: New period starts clean
- **GIVEN** the payday is 1 and the last day of November ended at −300,00 ₴
- **WHEN** it becomes 1 December
- **THEN** today's available amount is that day's daily limit, with nothing carried over

#### Scenario: Left at the end of a past day
- **GIVEN** the daily limit is 400,00 ₴, the period started on Monday, 300,00 ₴ was spent on Monday and 600,00 ₴ on Tuesday
- **WHEN** the end-of-day amount for Tuesday is worked out
- **THEN** it is −100,00 ₴
