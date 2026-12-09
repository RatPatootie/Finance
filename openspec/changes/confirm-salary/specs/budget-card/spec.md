# Spec Delta

## MODIFIED Requirements

### Requirement: Pay period on the back
The back of the card SHALL cover the pay period: from the day the last salary was added up to the day before the next scheduled payday, with no dates shown. It SHALL show the days left until payday, a time bar and a money bar comparing how much of the pay period has passed with how much of its budget is spent, and one line saying how far spending is under or over pace. While a payday has passed without its salary, it SHALL say how many days ago the payday was instead of the days left.

#### Scenario: Under pace
- **GIVEN** the payday is 25, the salary was added on 25 November, today is 2026-12-04 (10 days of a 30-day pay period passed), the pay-period budget is 11 690,16 ₴ and 2 000,00 ₴ was spent
- **WHEN** the back of the card is shown
- **THEN** it reads "21 days to payday", the time bar is a third full, the money bar is about 17 % full
- **AND** it says spending is under pace by the limits so far minus 2 000,00 ₴

#### Scenario: Payday today
- **GIVEN** the payday is 25, today is 2026-11-25, and the salary was added today
- **WHEN** the back of the card is shown
- **THEN** a new pay period starts today and it reads "30 days to payday"

#### Scenario: Salary early
- **GIVEN** the payday is 25 and the salary was added on 2026-12-23
- **WHEN** the back of the card is shown that day
- **THEN** a new pay period starts that day and it reads "33 days to payday"

#### Scenario: Salary late
- **GIVEN** the payday was 25 December and no salary has been added
- **WHEN** the back of the card is shown on 27 December
- **THEN** it reads "Payday was 2 days ago", and the bars still cover the period that started on 25 November
