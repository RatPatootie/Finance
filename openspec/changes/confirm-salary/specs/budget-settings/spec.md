# Spec Delta

## MODIFIED Requirements

### Requirement: Budget restarts on payday
Settings SHALL NOT have a separate budget reset day. The carry-over SHALL start again on the day the salary is added, which is normally the payday, and the payday hint SHALL say so. A reset day saved by an earlier build SHALL be ignored and SHALL stay stored unchanged.

#### Scenario: Payday sets the period
- **WHEN** the user picks payday 25
- **THEN** the hint says the budget starts again when the salary for the 25th is added, and Settings shows no "Budget reset day" row

#### Scenario: Existing users after the update
- **GIVEN** settings saved by an earlier build, with or without a reset day
- **WHEN** the new version opens
- **THEN** the period follows the payday and every stored setting is unchanged

#### Scenario: Early salary restarts the carry-over
- **GIVEN** the payday is 25 and the carry-over on 22 December is +600,00 ₴
- **WHEN** the salary is added on 23 December
- **THEN** 23 December starts with that day's limit only, with nothing carried over
