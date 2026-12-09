# Tasks

## 1. Backup core

- [x] 1.1 Add `core/backup/backup.ts` with `buildBackup`. Verify with unit tests that deleted records and unknown fields are kept and that the shape matches the format.
- [x] 1.2 Add `parseBackup` with per-record validation. Verify with unit tests for valid, not JSON, another app's JSON, a newer version, a negative amount, a bad date and a missing id.
- [x] 1.3 Add `planMerge`. Verify with unit tests: new, newer, older, equal, deleted-in-file-newer, only-on-device kept, the settings row, and restoring twice giving zero changes.
- [x] 1.4 Commit the fixture `core/backup/fixtures/backup-v1.json`. Verify with a spec that it parses and plans correctly, so future format versions must keep reading it.

## 2. Backup service

- [x] 2.1 Add `BackupService.export()`, which reads all three tables, builds the file and shares or downloads it. Verify with specs that a share `AbortError` is not an error and does not set "Last backup", and that a download fallback is used when `canShare` is false.
- [x] 2.2 Add `BackupService.restore(plan)` with a single Dexie transaction and `bulkPut`. Verify with specs using fake-indexeddb: a fresh device gets everything, local newer data wins, the second run makes no changes, and a write failure injected mid-way leaves every table unchanged.
- [x] 2.3 Add a spec that writes data as the current app version does, backs it up, restores it into an empty database, and checks deep equality of every row.

## 3. Data page UI

- [x] 3.1 Add the "Back up now" and "Last backup" rows to the Data page. Verify with specs for "Back up", "No lock secrets in the file", "After a backup" and "Never backed up".
- [x] 3.2 Add the "Restore from backup" row: a hidden file input, a parse error toast for each error kind, and a confirm sheet with the counts and the "newer data on this phone is kept" note. Verify with specs for "Not a backup", "Newer format", "Broken record", "Summary before restore" and "Cancel".
- [x] 3.3 After a restore, show a toast and refresh the repositories and signals. Verify with a spec that the home balance reflects the restored data without a reload.
- [ ] 3.4 Check it on iPhone Safari or a simulator: the share sheet offers "Save to Files", and the restore picker opens Files. Verify with screenshots in the PR.

## 4. Integration

- [x] 4.1 Run `ng test` and `ng build`. Verify that both pass and that the main bundle grows by less than 10 KB, with the backup code in the Data page's lazy chunk.
