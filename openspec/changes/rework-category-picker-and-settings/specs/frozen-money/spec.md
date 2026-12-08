# Spec Delta

## MODIFIED Requirements

### Requirement: Returning frozen money to the balance
The Frozen money page of Settings SHALL show each Frozen category with its frozen total and a Return action. Return SHALL take an amount on the keypad, from more than 0 up to the category's frozen total, and SHALL record it as a return dated today. A larger amount SHALL show an error and SHALL NOT be saved.

#### Scenario: Return part of the money
- **GIVEN** "Vacation" holds 2 000,00 ₴
- **WHEN** the user returns 500,00 ₴
- **THEN** "Vacation" holds 1 500,00 ₴ and free money grows by 500,00 ₴

#### Scenario: Cannot return more than is frozen
- **GIVEN** "Vacation" holds 2 000,00 ₴
- **WHEN** the user tries to return 2 500,00 ₴
- **THEN** an error is shown and nothing is saved
