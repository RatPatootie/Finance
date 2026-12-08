# week-overview Specification

## Purpose

Shows the user's week at a glance, with which days had spending and which went over the limit, and lets them open any day's records and move between weeks.

## Requirements

### Requirement: Week strip on the home screen
The home screen SHALL show, between the add button and the day's list, a strip of 7 day squares from Monday to Sunday of one Kyiv week, with a previous-week arrow on the left, a next-week arrow on the right, and a label with the week's dates. It SHALL open on the current week. Each square SHALL show the weekday and the day of the month.

#### Scenario: Current week on open
- **GIVEN** today is Tuesday 2026-11-24
- **WHEN** the home screen opens
- **THEN** the strip shows Monday 23 to Sunday 29 November with the label "23–29 Nov"

### Requirement: Switching weeks
The previous-week arrow SHALL show the week before. The next-week arrow SHALL show the week after, and SHALL be disabled while the current week is shown.

#### Scenario: Go back and forward
- **GIVEN** the strip shows 23–29 Nov
- **WHEN** the user taps the previous-week arrow
- **THEN** it shows 16–22 Nov
- **AND WHEN** the user taps the next-week arrow
- **THEN** it shows 23–29 Nov and the next-week arrow is disabled

#### Scenario: Across a month boundary
- **WHEN** the user goes back to the week containing 2026-11-01
- **THEN** the label reads "26 Oct – 1 Nov"

### Requirement: Day colours
Each day up to today SHALL be judged on its own, without carry-over:
- green when that day's budget spending is at most that day's daily limit, including a day with no spending;
- red when it is above the daily limit;
- plain when no daily share is set and the day has no spending;
- neutral when it has spending but no daily share is set.

Frozen records SHALL NOT count as spending here. Today SHALL have a ring. Days after today SHALL be dimmed and SHALL NOT be selectable.

#### Scenario: Within and over the limit
- **GIVEN** the daily limit is 500,00 ₴
- **AND** 900,00 ₴ was spent on Monday and 200,00 ₴ on Tuesday
- **WHEN** the strip is shown
- **THEN** Monday is red and Tuesday is green, although Tuesday ended below zero after carry-over

#### Scenario: No records
- **GIVEN** the daily share is set
- **WHEN** a past day has no records
- **THEN** its square is green

#### Scenario: No daily share
- **GIVEN** no daily share is set and an expense is dated 2026-11-20
- **WHEN** the week of 16–22 Nov is shown
- **THEN** 20 Nov is neutral

#### Scenario: Before the balance was set
- **GIVEN** the daily share is set, the balance was saved on 2026-11-24, and an expense within the limit is dated 2026-11-20
- **WHEN** the week of 16–22 Nov is shown
- **THEN** 20 Nov is green, because the budget does not depend on the balance

#### Scenario: Future days
- **GIVEN** today is Tuesday 2026-11-24
- **WHEN** the user taps Thursday 26
- **THEN** nothing happens and the square stays dimmed

### Requirement: Limit of a past day
The limit used for a day's colour SHALL be the monthly income times the daily share divided by the number of days in that day's month, rounded down to whole kopecks, using the current income and share.

#### Scenario: Same rule as today
- **GIVEN** the monthly income is 30 000,00 ₴ and the daily share is 40 %
- **WHEN** the colour of 2026-11-24 is worked out
- **THEN** its limit is 400,00 ₴, the same as today's limit

#### Scenario: Day in a 31-day month
- **GIVEN** the monthly income is 30 000,00 ₴ and the daily share is 40 %
- **WHEN** the colour of 2026-10-20 is worked out
- **THEN** its limit is 387,09 ₴

### Requirement: The chosen day fills the main list
The home screen's day list, below the week strip, SHALL show the chosen day. It SHALL start on today. Tapping a past day or today in the strip SHALL choose it: the list SHALL show that day's records, newest first, with its total, a heading with the day ("Today" for today), and the same edit and delete controls. The chosen day SHALL stay chosen when switching weeks. While a past day is chosen, the add button SHALL open the entry screen on that day.

#### Scenario: Choose a past day
- **GIVEN** 2 expenses were saved on Sunday 22 Nov and today is Monday 23 Nov
- **WHEN** the user goes to the previous week and taps Sunday 22
- **THEN** the list is headed "Sun 22 Nov" and shows those 2 expenses and their total

#### Scenario: Edit the chosen day
- **GIVEN** Sunday 22 Nov is chosen
- **WHEN** the user deletes one of its expenses from the list
- **THEN** the list and its total update, with Undo available

#### Scenario: Add to the chosen day
- **GIVEN** Sunday 22 Nov is chosen
- **WHEN** the user taps the add button
- **THEN** the entry screen opens with the date Sun 22 Nov

#### Scenario: Back to today
- **GIVEN** Sunday 22 Nov is chosen
- **WHEN** the user taps today in the strip
- **THEN** the list is headed "Today" and the add button opens the entry screen on today

### Requirement: A past day shows what was left
When a past day is chosen, the day list SHALL show, next to that day's total, how much of the budget was left at the end of the day ("X ₴ left"), or by how much it was over ("X ₴ over"), in the status colour.

#### Scenario: Past day shows what was left
- **GIVEN** the daily limit is 400,00 ₴, Sunday 22 Nov is the period's first day and 150,00 ₴ was spent that day
- **WHEN** the user chooses Sunday 22 Nov
- **THEN** the list shows the total 150,00 ₴ and "250,00 ₴ left"

#### Scenario: Past day ended over
- **GIVEN** the daily limit is 400,00 ₴, Sunday 22 Nov is the period's first day and 520,00 ₴ was spent that day
- **WHEN** the user chooses Sunday 22 Nov
- **THEN** the list shows "120,00 ₴ over" in red

### Requirement: Swipe the week strip
The week strip SHALL sit on its own panel. Swiping it to the left SHALL show the next week, but not beyond the current week. Swiping it to the right SHALL show the previous week. The days SHALL follow the finger while dragging, and the new week SHALL slide in from the side it comes from (a fade with reduced motion). The chosen day SHALL stay chosen. A mostly vertical gesture SHALL scroll the page instead.

#### Scenario: Swipe back and forward
- **GIVEN** the strip shows 23–29 Nov, the current week
- **WHEN** the user swipes right
- **THEN** it shows 16–22 Nov
- **AND WHEN** the user swipes left
- **THEN** it shows 23–29 Nov

#### Scenario: No swiping into the future
- **GIVEN** the strip shows the current week
- **WHEN** the user swipes left
- **THEN** it still shows the current week, after only a small resisting movement

#### Scenario: The new week slides in
- **WHEN** the user goes to the previous week by a swipe or the arrow
- **THEN** the new days slide in from the left
