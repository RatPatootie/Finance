# Spec Delta

## MODIFIED Requirements

### Requirement: Categories section in Settings
The Categories page of Settings SHALL list every category that is not deleted, in sort order, each with its icon, its name and its type (Normal or Frozen), and SHALL offer controls to add, rename and remove categories.

#### Scenario: Defaults are listed
- **GIVEN** only the five default categories exist
- **WHEN** the user opens the Categories page in Settings
- **THEN** it lists Food, Transport, Health, Shopping and Fun, each marked Normal

## ADDED Requirements

### Requirement: Choosing a category icon
The category sheet SHALL offer a fixed set of emoji icons and a "No icon" choice, both when adding and when editing. Saving SHALL store the chosen icon, or none, and SHALL give the category a new updated-at timestamp. Cancelling SHALL change nothing.

#### Scenario: Pick an icon for a new category
- **WHEN** the user adds "Coffee", picks ☕ and saves
- **THEN** "Coffee" is stored with the icon ☕ and its tile shows ☕

#### Scenario: Give an old category an icon
- **GIVEN** "Taxi" has no icon
- **WHEN** the user opens "Taxi", picks 🚕 and saves
- **THEN** "Taxi" has the icon 🚕 and its name, type and expenses are unchanged

#### Scenario: Remove an icon
- **GIVEN** "Coffee" has the icon ☕
- **WHEN** the user picks "No icon" and saves
- **THEN** "Coffee" has no icon and its tile shows "C"

#### Scenario: Cancel keeps the icon
- **GIVEN** "Coffee" has the icon ☕
- **WHEN** the user picks 🍰 and cancels
- **THEN** "Coffee" still has the icon ☕
