# Spec Delta

## ADDED Requirements

### Requirement: Budget restarts on payday
Settings SHALL NOT have a separate budget reset day. The carry-over SHALL start again on the payday, and the payday hint SHALL say so. A reset day saved by an earlier build SHALL be ignored and SHALL stay stored unchanged.

#### Scenario: Payday sets the period
- **WHEN** the user picks payday 25
- **THEN** the next budget period starts on the 25th, and Settings shows no "Budget reset day" row

#### Scenario: Existing users after the update
- **GIVEN** settings saved by an earlier build, with or without a reset day
- **WHEN** the new version opens
- **THEN** the period follows the payday and every stored setting is unchanged
