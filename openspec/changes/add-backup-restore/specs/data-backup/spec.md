# Spec Delta

## Purpose

Lets the user save all their data to a file they keep, and bring it back on the same or another device without losing anything.

## ADDED Requirements

### Requirement: Making a backup
The Data page SHALL have a "Back up now" control that creates a JSON backup file containing every expense, category and salary and the budget settings, deleted records included, with a format version and the time it was made. It SHALL NOT contain the app-lock PIN or passkey data. The file SHALL be offered through the system share sheet, or downloaded if file sharing is not supported.

#### Scenario: Back up
- **GIVEN** 120 expenses (2 deleted), 8 categories and budget settings
- **WHEN** the user taps "Back up now"
- **THEN** a file named like "finance-backup-2026-12-09.json" is offered with all 120 expenses, 8 categories and the settings

#### Scenario: No lock secrets in the file
- **GIVEN** the app lock is on with a PIN and a passkey
- **WHEN** the user makes a backup
- **THEN** the file contains no PIN, PIN hash or passkey data

#### Scenario: Empty app
- **GIVEN** there are no expenses yet
- **WHEN** the user makes a backup
- **THEN** the file is created with the categories, the settings and an empty expense list

#### Scenario: User closes the share sheet
- **WHEN** the user makes a backup and dismisses the share sheet
- **THEN** no error is shown and "Last backup" is not updated

### Requirement: Last backup time
The Data page SHALL show when this device last completed a backup, or "Never".

#### Scenario: After a backup
- **GIVEN** the user shared a backup on 2026-12-09
- **WHEN** the Data page is shown
- **THEN** "Last backup" reads "9 Dec 2026"

#### Scenario: Never backed up
- **WHEN** the Data page is shown on a device that never made a backup
- **THEN** "Last backup" reads "Never"

### Requirement: Checking a backup file
"Restore from backup" SHALL let the user choose a file and SHALL reject a file that is not a valid backup of this app, or has a newer format version than the app understands, with a message and no changes. A valid file SHALL be summarised before anything is written: how many records are new, how many will update this device, and how many are older or equal and will be skipped.

#### Scenario: Not a backup
- **WHEN** the user picks a photo or a JSON file of another app
- **THEN** the app says the file is not a Finance backup and changes nothing

#### Scenario: Newer format
- **GIVEN** a backup with a format version newer than this app knows
- **WHEN** the user picks it
- **THEN** the app asks the user to update the app first and changes nothing

#### Scenario: Broken record
- **GIVEN** a backup where one expense has a negative amount
- **WHEN** the user picks it
- **THEN** the app says the file is damaged and changes nothing

#### Scenario: Summary before restore
- **GIVEN** the phone has expenses A (updated Monday) and B, and the file has A (updated Tuesday), B (same copy) and C
- **WHEN** the user picks the file
- **THEN** the summary reads 1 new, 1 updated, 1 skipped, and nothing has changed yet

### Requirement: Restoring by merging
When the user confirms, the app SHALL write each record from the file only if this device has no record with that id, or the file's record has a later updated-at. Records that exist only on the device SHALL be kept. The whole restore SHALL be applied in one step: if any write fails, nothing SHALL change. After a restore, the home screen, statistics and Settings SHALL show the merged data.

#### Scenario: Restore on a new phone
- **GIVEN** a fresh install with only the default categories
- **WHEN** the user restores a backup with 300 expenses and 9 categories
- **THEN** all 300 expenses and 9 categories are on the phone, with their ids, dates and amounts unchanged, and the balance matches the old phone

#### Scenario: Newer data on the phone wins
- **GIVEN** expense A on the phone was edited after the backup was made
- **WHEN** the user restores that backup
- **THEN** A keeps the phone's newer amount

#### Scenario: Deletion in the file
- **GIVEN** expense A was deleted on the old phone after it was copied to the new phone, and the backup has A as deleted with a later updated-at
- **WHEN** the user restores the backup on the new phone
- **THEN** A is deleted on the new phone

#### Scenario: Records only on the phone are kept
- **GIVEN** the phone has an expense D that is not in the file
- **WHEN** the user restores
- **THEN** D is still there

#### Scenario: Restoring the same file twice
- **WHEN** the user restores the same backup twice
- **THEN** the second summary reads 0 new, 0 updated, and nothing changes

#### Scenario: Failure changes nothing
- **GIVEN** writing to device storage fails halfway through the restore
- **WHEN** the user confirms
- **THEN** an error is shown and the phone's data is exactly as before

#### Scenario: Cancel
- **WHEN** the user sees the summary and cancels
- **THEN** nothing changes

#### Scenario: Settings from the file
- **GIVEN** the file's budget settings were updated after the phone's
- **WHEN** the user restores
- **THEN** the balance, income, payday and daily share come from the file
