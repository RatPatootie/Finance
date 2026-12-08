# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
