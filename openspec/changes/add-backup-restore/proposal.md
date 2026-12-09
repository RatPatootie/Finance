# Proposal

## Why

The user's data exists only on one phone. Losing the phone, clearing Safari data or a storage eviction loses every expense, and there is no way to move to a new phone. A backup file the user keeps in Files or iCloud fixes both until sync exists, and stays useful afterwards.

## What Changes

- **Data page → "Back up now"** creates a JSON file with all expenses, categories, salaries and budget settings, including deleted records so deletions survive a restore. It opens the iOS share sheet (save to Files, iCloud, AirDrop…), or downloads the file where sharing files is unsupported.
- **"Last backup"** shows when this device last made a backup, or "Never".
- **Data page → "Restore from backup"** opens a file picker, checks the file, and shows a summary before anything changes: how many records are new, how many are newer than the ones on the phone, and how many are older and will be skipped. Restore runs only after the user confirms.
- Restore **merges**: a record from the file is written only if the phone does not have it, or if the file's copy was updated later. It never deletes records that exist only on the phone. If any part fails, nothing is written.
- The app-lock PIN and passkey are never put in the backup.

## Capabilities

### New Capabilities

- `data-backup`: making a backup file, and restoring it by merging.

### Modified Capabilities

None. The Data page from `add-storage-persistence` gets new rows, which are described in `data-backup`.

## Impact

- Frontend only; no backend changes.
- Stored user data:
  - Backup only reads.
  - Restore writes existing record types with their existing fields, using the same last-write-wins rule that sync will use. No schema change and no Dexie version.
  - Old backup files must keep restoring as the format evolves, so the file carries a format version.
- Code:
  - `core/backup/backup.ts` (pure build, validate and merge functions);
  - a backup service that uses Dexie in a single transaction;
  - rows and a confirm sheet on the Data page.
- "Last backup" time is kept in `localStorage`. It is device information, not user data.
- Depends on `add-storage-persistence` for the Data page.
