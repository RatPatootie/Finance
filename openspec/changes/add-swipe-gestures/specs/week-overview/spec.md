# Spec Delta

## ADDED Requirements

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
