# Spec Delta

## ADDED Requirements

### Requirement: Counting a category in the daily budget
Each Normal category SHALL have a "Counts in daily budget" switch in its sheet in Settings, on by default and for existing categories. When it is off, the category's expenses SHALL still be saved, listed and taken off the balance, but SHALL NOT count as budget spending, and the list SHALL mark them "not in budget". Frozen categories SHALL NOT show the switch.

#### Scenario: Turn a category off
- **GIVEN** "Rent" counts in the daily budget
- **WHEN** the user turns its switch off and saves
- **THEN** new and past "Rent" expenses no longer count against the daily budget, and are marked "not in budget" in the list

#### Scenario: Existing categories after the update
- **GIVEN** categories saved by the previous version
- **WHEN** the new version opens
- **THEN** every Normal category counts in the daily budget

#### Scenario: Frozen categories have no switch
- **WHEN** the user opens a Frozen category in Settings
- **THEN** no "Counts in daily budget" switch is shown
