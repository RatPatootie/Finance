# Spec Delta

## MODIFIED Requirements

### Requirement: Edit an expense
Tapping an expense in today's list SHALL open an editor for its amount, category, date and note, with the same amount rules, the same no-future-date rule and the same active-category list as entry. The note SHALL be optional, trimmed and at most 100 characters; an empty note SHALL be stored as no note. Saving SHALL update the record and its updated-at. Cancelling SHALL change nothing.

#### Scenario: Change amount
- **GIVEN** an expense of 8500 kopecks in "Food"
- **WHEN** the user edits the amount to "58" and saves
- **THEN** the expense is 5800 kopecks and today's total updates

#### Scenario: Move to another day
- **GIVEN** an expense dated today
- **WHEN** the user changes its date to yesterday and saves
- **THEN** it leaves today's list and today's total

#### Scenario: Zero amount rejected in editor
- **WHEN** the user clears the amount in the editor
- **THEN** saving is disabled

#### Scenario: Cancel
- **WHEN** the user changes fields and cancels
- **THEN** the stored expense is unchanged

#### Scenario: Add a note
- **GIVEN** an expense of 1 240,00 ₴ in "Shopping"
- **WHEN** the user types "  Winter boots " as the note and saves
- **THEN** the expense has the note "Winter boots" and the list shows it under the expense

#### Scenario: Clear a note
- **GIVEN** an expense with the note "Boots"
- **WHEN** the user clears the note and saves
- **THEN** the expense has no note

#### Scenario: Note too long
- **WHEN** the user types a 101st character in the note
- **THEN** the note field does not accept it

### Requirement: Expense record
Each expense SHALL have a client-generated unique id, amount in kopecks, category id, date (YYYY-MM-DD, Kyiv), created-at and updated-at timestamps, a deleted flag, and optionally a note.

#### Scenario: New expense has sync fields
- **WHEN** an expense is saved
- **THEN** it has a unique id, deleted = false, and created-at equal to updated-at

#### Scenario: Edit bumps updated-at only
- **WHEN** an expense is edited
- **THEN** updated-at is later than before and id and created-at are unchanged

#### Scenario: Expenses saved before notes existed
- **GIVEN** expenses saved by the previous version, without a note field
- **WHEN** the new version lists and edits them
- **THEN** they show no note, and saving one without typing a note stores no note
