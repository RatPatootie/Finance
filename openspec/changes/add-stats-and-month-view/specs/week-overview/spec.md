# Spec Delta

## ADDED Requirements

### Requirement: Month calendar
The week strip's label SHALL be a control with a calendar icon. Tapping it, unlike tapping a day, SHALL open a sheet with the calendar month of the chosen day: a title with the month and year, weekday headings from Monday, and every day of the month in its week row. Days SHALL use the week strip's colours, today SHALL have a ring, and the chosen day SHALL be marked.

#### Scenario: Open the month
- **GIVEN** today is Tuesday 2026-12-08 and today is chosen
- **WHEN** the user taps the week label
- **THEN** a sheet titled "December 2026" shows 1–31 December in rows starting on Monday, with 8 December ringed and marked as chosen

#### Scenario: Colours match the week strip
- **GIVEN** the daily limit is 400,00 ₴, 520,00 ₴ was spent on 3 Dec and nothing on 4 Dec
- **WHEN** the month sheet for December is shown
- **THEN** 3 Dec is red and 4 Dec is green

#### Scenario: Opens on the chosen day's month
- **GIVEN** Sunday 22 Nov 2026 is chosen
- **WHEN** the user taps the week label
- **THEN** the sheet shows November 2026

### Requirement: Switching months
The month sheet SHALL have previous-month and next-month arrows, and swiping it left or right SHALL do the same. It SHALL NOT go past the current month.

#### Scenario: Previous month
- **GIVEN** the sheet shows December 2026
- **WHEN** the user taps the previous-month arrow or swipes right
- **THEN** it shows November 2026

#### Scenario: No future months
- **GIVEN** the sheet shows the current month
- **WHEN** the user swipes left
- **THEN** it still shows the current month and the next-month arrow is disabled

### Requirement: Choosing a day in the month calendar
Tapping a day up to today in the month sheet SHALL choose it, as tapping it in the week strip does, SHALL move the week strip to the week of that day and SHALL close the sheet. Days after today SHALL be dimmed and SHALL NOT be selectable. Closing the sheet without tapping a day SHALL change nothing.

#### Scenario: Choose a day from another week
- **GIVEN** today is 2026-12-08 and the month sheet shows November 2026
- **WHEN** the user taps 12 November
- **THEN** the sheet closes, the week strip shows 9–15 Nov and the list is headed "Thu 12 Nov"

#### Scenario: Future day
- **GIVEN** today is 2026-12-08
- **WHEN** the user taps 20 December in the month sheet
- **THEN** nothing happens and the sheet stays open

#### Scenario: Close without choosing
- **GIVEN** today is chosen and the month sheet is open
- **WHEN** the user closes the sheet
- **THEN** today is still chosen and the week strip is unchanged
