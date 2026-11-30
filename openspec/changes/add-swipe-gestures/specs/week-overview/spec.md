# Spec Delta

## ADDED Requirements

### Requirement: Swipe the week strip
Swiping the week strip to the left SHALL show the next week, but not beyond the current week. Swiping it to the right SHALL show the previous week. The chosen day SHALL stay chosen. A mostly vertical gesture SHALL scroll the page instead.

#### Scenario: Swipe back and forward
- **GIVEN** the strip shows 23–29 Nov, the current week
- **WHEN** the user swipes right
- **THEN** it shows 16–22 Nov
- **AND WHEN** the user swipes left
- **THEN** it shows 23–29 Nov

#### Scenario: No swiping into the future
- **GIVEN** the strip shows the current week
- **WHEN** the user swipes left
- **THEN** it still shows the current week
