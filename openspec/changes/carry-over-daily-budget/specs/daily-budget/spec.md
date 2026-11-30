# Spec Delta

## ADDED Requirements

### Requirement: Budget period
The budget SHALL run in periods. A period SHALL start on the budget reset day of a month and end on the day before the next reset day. A reset day past the end of a short month SHALL fall on that month's last day. Without a chosen reset day it SHALL be 1.

#### Scenario: Default period is the calendar month
- **GIVEN** the reset day is 1
- **WHEN** today is 2026-11-24
- **THEN** the period is 2026-11-01 to 2026-11-30

#### Scenario: Period across two months
- **GIVEN** the reset day is 25
- **WHEN** today is 2026-12-03
- **THEN** the period is 2026-11-25 to 2026-12-24

#### Scenario: Reset day in a short month
- **GIVEN** the reset day is 31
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
- **GIVEN** the reset day is 1 and the last day of November ended at −300,00 ₴
- **WHEN** it becomes 1 December
- **THEN** today's available amount is that day's daily limit, with nothing carried over

#### Scenario: Left at the end of a past day
- **GIVEN** the daily limit is 400,00 ₴, the period started on Monday, 300,00 ₴ was spent on Monday and 600,00 ₴ on Tuesday
- **WHEN** the end-of-day amount for Tuesday is worked out
- **THEN** it is −100,00 ₴

## MODIFIED Requirements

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
