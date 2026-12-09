# Design

## Context

- The Dexie database `finance` has the tables `expenses`, `categories` and `settings` (version 2). Every record has `updatedAt` (ISO), and expenses and categories have `isDeleted` (0 | 1). `nextTimestamp` keeps edits strictly increasing.
- The lock data (`core/security/app-lock.ts`) is stored in `localStorage`, not in Dexie, so it is excluded by construction.
- Safari on iOS supports `navigator.share({ files })` and `canShare` (15+). `<input type="file">` opens the Files picker.

## Goals / Non-Goals

**Goals:** a lossless round trip; a safe merge with a preview; forward-compatible files.

**Non-Goals:** encrypting the file (it is the user's own file; noted as a possible later option); automatic or scheduled backups (iOS PWAs cannot write files in the background); a "replace everything" restore.

## Decisions

### 1. File format

```json
{ "format": "finance-backup", "version": 1, "createdAt": "…ISO…", "appVersion": "…",
  "data": { "expenses": [...], "categories": [...], "settings": [...], "salaries": [...] } }
```

- Records are written exactly as stored: all fields, unknown future fields included, so the round trip is lossless.
- Money stays as integer kopecks.
- `salaries` (added by `confirm-salary`) is included, since the balance depends on it. A file without it reads as having no salaries.

### 2. Pure core (`core/backup/backup.ts`)

- `buildBackup(rows, now)` builds the file.
- `parseBackup(text)` returns `Result<Backup, 'not-backup' | 'newer-version' | 'damaged'>`. It validates per record: a string id, integer kopecks ≥ 1, a `YYYY-MM-DD` date, an ISO `updatedAt`, `isDeleted` of 0 or 1, and a name length within the limit.
- `planMerge(local, incoming)` returns `{ new, updated, skipped, writes }`. It compares `updatedAt` per id, and a later value wins (a strictly greater ISO string, after normalising to `Date`).
- All three are pure functions, so unit tests cover them fully.

### 3. Applying the merge

Use one `db.transaction('rw', expenses, categories, settings, salaries)` with `bulkPut(writes)`; the merge is planned again inside it, so data changed after the summary is still compared. Dexie aborts the transaction on any error, so it is all or nothing.
- Records are put as they are, keeping their `updatedAt`, so a later sync sees the right winner.
- Restored categories that are deleted locally but newer in the file come back. That is last-write-wins, the same rule sync will use.

### 4. Sharing

- `new File([json], name, { type: 'application/json' })`.
- If `navigator.canShare({ files })`, call `share()`. `AbortError` means the user dismissed it, which is not an error, and "Last backup" is not updated. Otherwise, download through an object URL.
- "Last backup" is set after `share()` resolves or the download starts. It is kept in `localStorage` (`finance.lastBackupAt`).

### 5. Large files

The data is a few thousand records, which is well under a few MB. Reading the text and calling `JSON.parse` is fine; there is no streaming.

## Risks / Trade-offs

- [A device clock that is wrong makes the "later wins" rule pick the wrong copy] → the same risk exists for sync. The summary shows the counts, so a surprising number is visible before confirming.
- [The user restores a very old backup expecting it to undo changes] → merge never rolls back newer data. The confirm sheet says so in one line.
- [The backup file is unencrypted personal finance data] → the confirm text tells the user where they are saving it. Encryption is a possible later change.

## Migration Plan

No schema change. Format version 1 is introduced here. Future versions must keep reading version 1 files, and a spec fixture of a v1 file is committed for that.
