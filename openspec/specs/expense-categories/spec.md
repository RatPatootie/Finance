# expense-categories Specification

## Purpose

Defines the categories an expense can belong to: the default set created on first launch, what a category consists of, and which categories the entry screen offers.

## Requirements

### Requirement: Default categories are seeded once
On first launch, when the device has no categories, the system SHALL create five categories in this order: Food, Transport, Health, Shopping, Fun. It SHALL NOT seed them again once any category exists.

#### Scenario: First launch on a new device
- **GIVEN** the local database has no categories
- **WHEN** the app starts
- **THEN** the categories Food, Transport, Health, Shopping and Fun exist, in that order

#### Scenario: Later launches do not duplicate defaults
- **GIVEN** the default categories were already created
- **WHEN** the app starts again
- **THEN** exactly one category with each default name exists

#### Scenario: Seeding works offline
- **GIVEN** the device has no network connection and no categories
- **WHEN** the app starts
- **THEN** the five default categories are created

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

### Requirement: Existing expenses keep their category name
An expense whose category is later hidden or deleted SHALL still show that category's name in lists.

#### Scenario: Expense of a hidden category
- **GIVEN** an expense recorded under "Fun"
- **AND** "Fun" is later marked hidden
- **WHEN** today's list is shown
- **THEN** the expense still shows the category "Fun"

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
