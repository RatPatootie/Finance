# Spec Delta

## ADDED Requirements

### Requirement: Budget reset day
Settings SHALL have a "Budget reset day" row where the user picks a day of the month from 1 to 31 on the same day grid as the payday. Until chosen it SHALL read "Day 1". The carry-over SHALL start again on that day.

#### Scenario: Pick the reset day
- **WHEN** the user picks 25
- **THEN** the row reads "Day 25" and the next period starts on the 25th

#### Scenario: Existing users after the update
- **GIVEN** settings saved by the previous version, with no reset day
- **WHEN** the new version opens
- **THEN** the reset day reads "Day 1" and the other settings are unchanged
