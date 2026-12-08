# Spec Delta

## MODIFIED Requirements

### Requirement: Category record
Each category SHALL have a stable client-generated unique id, a display name, a sort order, a hidden flag, an updated-at timestamp, a deleted flag and an optional icon, so it can be synced and managed in Settings later. Categories saved before icons existed SHALL have no icon and SHALL keep working unchanged.

#### Scenario: Seeded category has sync fields
- **WHEN** the default categories are created
- **THEN** each one has a unique id, hidden = false, deleted = false and an updated-at timestamp

#### Scenario: Defaults on a new device get icons
- **WHEN** the default categories are created on a new device
- **THEN** Food, Transport, Health, Shopping and Fun each have an icon

#### Scenario: Categories from the previous version
- **GIVEN** categories saved by the previous version, without icons
- **WHEN** the new version opens
- **THEN** every category, its name, type and expenses are unchanged and no icon is written to it

### Requirement: Entry picker shows active categories only
The entry picker, the entry screen and its "More" sheet together, SHALL offer every category that is not hidden and not deleted, in sort order. It SHALL NOT offer any control to create, rename or delete a category; those actions belong to Settings.

#### Scenario: Picker lists defaults in order
- **GIVEN** only the default categories exist
- **WHEN** the entry screen opens
- **THEN** it shows the tiles Food, Transport, Health, Shopping, Fun in that order

#### Scenario: Hidden category is not offered
- **GIVEN** the category "Fun" is marked hidden
- **WHEN** the entry screen opens
- **THEN** no "Fun" tile is shown on the screen or in the "More" sheet

#### Scenario: No add-category control on the entry screen
- **WHEN** the entry screen or its "More" sheet is shown
- **THEN** it has no control to add, rename or delete categories

## ADDED Requirements

### Requirement: Category tile shows its icon
A category tile SHALL show the category's icon above its name. A category without an icon SHALL show the first letter of its name, upper-cased, in its place. Frozen categories SHALL still carry the snowflake mark.

#### Scenario: Category with an icon
- **GIVEN** "Coffee" has the icon ☕
- **WHEN** the entry screen shows "Coffee"
- **THEN** its tile shows ☕ above the name

#### Scenario: Category without an icon
- **GIVEN** "taxi" was saved by the previous version and has no icon
- **WHEN** the entry screen shows it
- **THEN** its tile shows "T" above the name
