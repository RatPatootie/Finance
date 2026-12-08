# Spec Delta

## Purpose

Shows the user where their money went over a budget period: totals, a breakdown by category and spending per day against the daily limit.

## ADDED Requirements

### Requirement: Statistics screen
The home screen header SHALL have a statistics icon next to the Settings control. It SHALL open the Statistics screen, which SHALL have a back control to the home screen. The screen SHALL show one budget period, from payday to the day before the next payday, with its dates as the title. It SHALL open on the current period.

#### Scenario: Open statistics
- **GIVEN** the payday is 25 and today is 2026-12-08
- **WHEN** the user taps the statistics icon on the home screen
- **THEN** the Statistics screen opens titled "25 Nov – 24 Dec"

#### Scenario: Back to home
- **GIVEN** the Statistics screen is shown
- **WHEN** the user taps back
- **THEN** the home screen is shown

### Requirement: Switching periods
A previous-period arrow SHALL show the period before. A next-period arrow SHALL show the period after, and SHALL be disabled while the current period is shown.

#### Scenario: Go back one period
- **GIVEN** the payday is 1, today is 2026-12-08 and the screen shows "1–31 Dec"
- **WHEN** the user taps the previous-period arrow
- **THEN** it is titled "1–30 Nov"
- **AND** the next-period arrow is enabled

#### Scenario: No future periods
- **GIVEN** the current period is shown
- **WHEN** the screen is shown
- **THEN** the next-period arrow is disabled

#### Scenario: Payday in a short month
- **GIVEN** the payday is 31 and today is 2027-03-10
- **WHEN** the Statistics screen opens
- **THEN** it is titled "28 Feb – 30 Mar"
- **AND WHEN** the user goes back one period
- **THEN** it is titled "31 Jan – 27 Feb"

### Requirement: Period totals
The screen SHALL show what was spent in the period, the average per day and a comparison with the previous period. Spent SHALL be every non-deleted expense outside Frozen categories dated in the period up to today, whether or not its category counts in the daily budget. The average SHALL divide it by the days from the period start through today, or by all the period's days for a past period, rounded down to kopecks.

#### Scenario: Current period
- **GIVEN** the period started 2026-12-01, today is 2026-12-08 and 4 000,00 ₴ was spent since then
- **WHEN** the screen is shown
- **THEN** it reads 4 000,00 ₴ spent and 500,00 ₴ a day on average

#### Scenario: Past period
- **GIVEN** the period 1–30 Nov 2026 had 9 000,00 ₴ of expenses
- **WHEN** that period is shown
- **THEN** it reads 9 000,00 ₴ spent and 300,00 ₴ a day on average

#### Scenario: Frozen and deleted records are left out
- **GIVEN** the period has a 300,00 ₴ expense, a deleted 100,00 ₴ expense and a 2 000,00 ₴ freeze
- **WHEN** the screen is shown
- **THEN** spent reads 300,00 ₴

#### Scenario: Categories outside the daily budget still count
- **GIVEN** "Rent" does not count in the daily budget and 8 000,00 ₴ was spent on it in the period
- **WHEN** the screen is shown
- **THEN** the 8 000,00 ₴ is included in spent

### Requirement: Comparison with the previous period
The comparison SHALL take the same number of days from the start of the previous period, or all of it if it is shorter, and SHALL show the difference in money, as "X ₴ more" or "X ₴ less" than then, or "Same as last period" when equal.

#### Scenario: Spent more than last time
- **GIVEN** today is the 8th day of the period, 4 000,00 ₴ was spent so far, and the first 8 days of the previous period had 3 500,00 ₴
- **WHEN** the screen is shown
- **THEN** it reads "500,00 ₴ more than last period"

#### Scenario: Spent less
- **GIVEN** a past period with 9 000,00 ₴ and the period before it with 10 000,00 ₴
- **WHEN** that past period is shown
- **THEN** it reads "1 000,00 ₴ less than last period"

#### Scenario: Previous period is shorter
- **GIVEN** the payday is 1, today is 2027-03-31 and the period has 31 days
- **WHEN** the comparison is worked out
- **THEN** all 28 days of February 2027 are used

### Requirement: Spending by category
The screen SHALL show a donut chart and a list of every category with spending in the period, largest first, each with its name, amount and share of spent in whole percent. Frozen categories SHALL NOT be listed. Expenses of a hidden or removed category SHALL be listed under its name.

#### Scenario: Shares
- **GIVEN** the period has 3 000,00 ₴ in "Food", 1 000,00 ₴ in "Transport" and nothing else
- **WHEN** the screen is shown
- **THEN** the list is Food 3 000,00 ₴ 75 %, then Transport 1 000,00 ₴ 25 %

#### Scenario: Equal amounts
- **GIVEN** "Fun" and "Food" each have 500,00 ₴ in the period
- **WHEN** the list is shown
- **THEN** they are ordered by name: Food, then Fun

#### Scenario: Removed category
- **GIVEN** an expense of 200,00 ₴ in "Fun", and "Fun" was later hidden
- **WHEN** the period is shown
- **THEN** "Fun" is listed with 200,00 ₴

### Requirement: Spending by day
The screen SHALL show a bar for every day of the period with that day's budget spending, the same spending the week strip judges. When a daily share is set, a line SHALL mark the daily limit, and bars above their day's limit SHALL be red, the others green. Days after today SHALL have no bar.

#### Scenario: Over and within the limit
- **GIVEN** the daily limit is 400,00 ₴, 520,00 ₴ was spent on 3 Dec and 150,00 ₴ on 4 Dec
- **WHEN** the current period is shown
- **THEN** the 3 Dec bar is red, the 4 Dec bar is green and the limit line is at 400,00 ₴

#### Scenario: No daily share
- **GIVEN** no daily share is set
- **WHEN** the screen is shown
- **THEN** the bars are neutral and there is no limit line

#### Scenario: Future days
- **GIVEN** today is 2026-12-08 in the period 1–31 Dec
- **WHEN** the screen is shown
- **THEN** 9–31 Dec have no bars

### Requirement: Empty period
A period with no expenses outside Frozen categories SHALL show 0,00 ₴ spent and say "No expenses in this period" instead of the category chart and list.

#### Scenario: Nothing spent
- **GIVEN** the shown period has no expenses
- **WHEN** the screen is shown
- **THEN** it reads 0,00 ₴ spent and "No expenses in this period"

### Requirement: Statistics only read data
The Statistics screen SHALL only read stored data and SHALL work offline. Opening it SHALL NOT change any stored record.

#### Scenario: Offline
- **GIVEN** the device has no network
- **WHEN** the user opens Statistics
- **THEN** the screen shows the current period's figures
