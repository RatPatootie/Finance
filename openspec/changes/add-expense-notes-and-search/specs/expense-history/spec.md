# Spec Delta

## Purpose

Lets the user find any past expense by its note or category and over any period, and see how much the found expenses add up to.

## ADDED Requirements

### Requirement: Opening History
The home screen header SHALL have a search control that opens the History screen, which SHALL have a back control to the home screen. By default History SHALL show the current budget period, newest first, grouped by day.

#### Scenario: Open History
- **GIVEN** the home screen is shown
- **WHEN** the user taps the search control
- **THEN** History shows the current period's expenses grouped by day, newest day first

#### Scenario: Empty
- **GIVEN** there are no expenses in the current period
- **WHEN** History opens
- **THEN** it says there is nothing in this period

### Requirement: Searching expenses
Typing in the search field SHALL show only expenses whose note or category name contains every typed word, ignoring case and apostrophe variants. Deleted expenses SHALL never be shown.

#### Scenario: Find by note
- **GIVEN** expenses with the notes "Winter boots" and "Coffee with Ira"
- **WHEN** the user types "boots"
- **THEN** only "Winter boots" is shown

#### Scenario: Find by category
- **WHEN** the user types "food"
- **THEN** every expense in the "Food" category in the period is shown

#### Scenario: Several words
- **GIVEN** a "Health" expense with the note "аптека ліки" and a "Health" expense with the note "стоматолог"
- **WHEN** the user types "health ліки"
- **THEN** only the first is shown

#### Scenario: Apostrophes
- **GIVEN** an expense with the note "Кав’ярня"
- **WHEN** the user types "кав'ярня"
- **THEN** it is shown

#### Scenario: Deleted is hidden
- **GIVEN** a deleted expense with the note "boots"
- **WHEN** the user types "boots"
- **THEN** it is not shown

#### Scenario: No results
- **WHEN** nothing matches
- **THEN** History says nothing was found and the total reads 0,00 ₴

### Requirement: Filtering by category and period
History SHALL offer a category filter (several categories can be chosen) and a period filter: this budget period, the previous one, a calendar month with expenses, or all time. Search and filters SHALL combine.

#### Scenario: Two categories
- **WHEN** the user chooses "Food" and "Fun"
- **THEN** only expenses in those two categories are shown

#### Scenario: All time
- **GIVEN** expenses from September to December
- **WHEN** the user chooses "All time" and types "boots"
- **THEN** matching expenses from all four months are shown

#### Scenario: Removed category
- **GIVEN** "Bills" was removed and its expenses moved to "Other"
- **WHEN** the user opens the category filter
- **THEN** "Bills" is not offered, and the moved expenses are found under "Other"

### Requirement: Total of what is shown
History SHALL show the total of the shown expenses. Frozen and Return records SHALL be listed with their type and left out of that total.

#### Scenario: Total
- **GIVEN** the shown records are 100,00 ₴ "Food", 50,00 ₴ "Fun" and 1 000,00 ₴ frozen in "Vacation"
- **WHEN** History shows them
- **THEN** the total reads 150,00 ₴, and "Vacation" is marked Frozen

### Requirement: Editing from History
Tapping a result SHALL open the expense editor. After saving or deleting, History SHALL reflect the change, keeping the search and filters.

#### Scenario: Fix a note from History
- **GIVEN** History shows "boots" results
- **WHEN** the user opens one, changes the amount and saves
- **THEN** History still shows the "boots" results, with the new amount and total

#### Scenario: Delete from History
- **WHEN** the user deletes a result in the editor
- **THEN** it disappears from History and the total drops
