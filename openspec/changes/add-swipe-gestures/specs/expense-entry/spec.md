# Spec Delta

## ADDED Requirements

### Requirement: Swipe a row to delete
Swiping a row in the day list from right to left past a third of its width SHALL delete it in the same way as the trash button, with Undo. While swiping, the row SHALL follow the finger and show a red delete area behind it. Below the threshold it SHALL slide back and nothing SHALL be deleted. A mostly vertical gesture SHALL scroll the list instead.

#### Scenario: Swipe far enough
- **GIVEN** the day list shows an expense of 40,00 ₴
- **WHEN** the user swipes it from right to left past a third of its width
- **THEN** it is deleted and an Undo action is offered

#### Scenario: Short swipe
- **WHEN** the user swipes a row left by less than a third of its width and lets go
- **THEN** the row slides back and nothing is deleted

#### Scenario: Left to right does nothing
- **WHEN** the user swipes a row from left to right
- **THEN** the row slides back and nothing is deleted
