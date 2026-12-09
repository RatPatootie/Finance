# Design

## Context

- Dexie `FinanceDb` is at version 2: `expenses`, `categories` and `settings`. Repositories in `core/db/*.repository.ts` do all writes, with `nextTimestamp` for `updatedAt`, and use soft delete.
- The server contract is in `add-sync-api` (`openspec/changes/add-sync-api/specs/sync-api/spec.md`):
  - push of at most 500 records, applying last write wins;
  - paged pull with an opaque cursor;
  - Easy Auth token in the `X-ZUMO-AUTH` header;
  - `/.auth/refresh`;
  - 503 with `Retry-After` while the database wakes.
- The app lock keeps its data in `localStorage` and is not synced.

## Goals / Non-Goals

**Goals:**
- No lost writes: a change is queued in the same IndexedDB transaction as the change itself.
- No echo of pulled records.
- Background, battery-friendly, and works on an iOS PWA (no Background Sync API on iOS).

**Non-Goals:**
- Syncing the app-lock settings.
- Field-level merge (the whole record is the unit).
- Conflict UI.
- Syncing across users.

## Decisions

### 1. Schema: Dexie version 3, additive

```ts
this.version(3).stores({
  outbox: 'key, queuedAt',   // key = `${table}:${id}`; value {key, table, id, queuedAt}
  syncState: 'id',           // {id:'sync', cursor?, lastSuccessAt?, firstSyncDone, accountName?}
});
```

- The outbox stores only references. Push reads the current record, so 10 edits to one expense push once.
- No upgrade callback is needed; the existing tables are unchanged.

### 2. Queueing with Dexie hooks
- `creating`, `updating` and `deleting` hooks on the three tables add an outbox entry inside the same transaction. The hooks are registered only while signed in.
- When the user signs in, every existing record is enqueued once in a single transaction.
- Pulled records are written in a transaction tagged `source = 'sync'`. The hooks see the tag and skip queueing, which is the no-echo rule.
- *Alternative: change each repository method.* Rejected: easy to miss one; hooks cover every write path, including restore from backup.

### 3. The sync engine (`SyncService`)
- One run at a time, guarded by a promise lock and a Web Locks API `navigator.locks` lock when available, for multiple tabs.
- A run:
  1. **refresh token if needed**;
  2. **push**: drain the outbox in batches of 500, read the current rows, POST, and on success delete those outbox keys, but only if their `queuedAt` is unchanged, so an edit made during the push stays queued;
  3. **pull**: loop until `hasMore` is false; per page, in one `sync`-tagged transaction, apply last write wins against local rows and store the cursor;
  4. on the first run, run the **category dedupe**;
  5. set `lastSuccessAt`.
- Triggers:
  - app start;
  - `visibilitychange` to visible;
  - `online`;
  - 5 s after the last outbox write (debounced);
  - "Sync now";
  - every 10 minutes while visible.
- Backoff: 5 s, 15 s, 1 min, 5 min, then 15 min; `Retry-After` is honoured; "Sync now" resets the delay.

### 4. Pull-side last write wins with pending local edits
A pulled record replaces the local one only if `remote.updatedAt > local.updatedAt`. If the local copy is newer, it is already in the outbox (or will be enqueued at sign-in), so the next push corrects the server.

### 5. First-sync category dedupe
- This runs after the first full pull, when `firstSyncDone` is false.
- For each name (case-insensitive, trimmed) with more than one active category, keep the one that came from the server (it has a `Version` origin). If several did, keep the oldest by `updatedAt`.
- Move the other categories' expenses to the kept one, using the existing move logic, and soft-delete the others. These are normal (non-`sync`) writes, so they get queued and pushed.
- Then set `firstSyncDone`.

### 6. Auth
- `SyncAuth` stores `{token, expiresAt?, accountName}` in `localStorage['finance.sync']`. No `finance.sync` entry means sync is off, which is the default. While it is off, no code path calls the API: the engine, hooks and triggers are not started.
- Refresh: `GET /.auth/refresh` with the header. If that returns 401, the state becomes "Sign-in expired" and the queue is kept.
- `apiBaseUrl` comes from `environment.ts`.
- The provider choice is a list in config: `['google', 'aad']` (Google and Microsoft).

### 6a. Sign-in from the Home Screen app (iOS)
An iOS Home Screen web app has **its own storage, separate from Safari**. A sign-in started from it can come back in a Safari view, or in Safari itself, instead of the installed app. If the callback simply saved `#token` to `localStorage`, it could land in the wrong storage and the installed app would stay signed out. The flow therefore does not depend on where the callback lands:

1. The installed app creates a random `state` (32 bytes, `crypto.getRandomValues`), keeps it in memory and in `sessionStorage`, and opens the sign-in in a new window: `window.open(api + '/.auth/login/' + provider + '?session_mode=token&post_login_redirect_uri=' + origin + '/auth/callback?state=' + state)`.
2. `/auth/callback` runs wherever iOS opened it. It reads `#token` and `state`, strips the hash, and then:
   - **(a) the same storage as the app** (its `sessionStorage` has that `state`, e.g. desktop or same-window): saves the token directly;
   - **(b) any other context**: calls `POST /api/auth/handoff` with `{state}` and the `X-ZUMO-AUTH` header, then shows "Signed in — return to Finance". It also tries `window.opener.postMessage({state, token}, origin)` and `window.close()`, which helps where they are supported.
3. While waiting, the installed app listens for `message` events (origin-checked, `state` must match) **and** polls `POST /api/auth/handoff/claim` with `{state}` every 2 s, and on `visibilitychange` to visible, for up to 2 minutes. Whichever delivers the token first wins. The server hands a `state` out once and forgets it after 2 minutes.
4. The app checks the token with `/api/me`, saves it, and starts syncing (after unlock, see 6b).

- *Alternative: redirect in the same window* (`location.assign`). It works on desktop, but on iOS the return may land outside the Home Screen app. It is kept only as path (a).
- *Alternative: copy and paste a code by hand.* It is the last resort if the prototype (task 0.1) shows both automatic paths fail. Recorded here, not built.

The handoff endpoints are a small addition to `add-sync-api`; see its spec requirement "Sign-in handoff".

### 6b. Independence from the app lock
- The lock (`core/security/app-lock.ts`) gates the whole UI before any route renders, including `/auth/callback` in the installed app. Sync only stores the token behind it; nothing in sync reads or writes the lock's `localStorage` keys.
- The engine starts only after the app is unlocked. That is the `AppLock` unlocked signal, or immediately when the lock is off.
- A test checks that the push payload builder takes only rows from the `expenses`, `categories` and `settings` tables, so lock data cannot be sent.

### 7. Status
A `syncStatus` signal: `off | syncing | synced(at) | offline(n) | waking | expired | error(n)`. "waking" means a request has been in flight for more than 5 s, or the server answered 503.

## Risks / Trade-offs

- [iOS suspends PWAs in the background, so no sync runs while the app is closed] → sync runs on open and on return to the foreground, and the queue survives in IndexedDB.
- [A wrong clock on one device wins merges] → the server rejects timestamps more than 1 day ahead. `nextTimestamp` keeps local edits monotonic.
- [The dedupe merges two categories the user meant to keep apart] → it runs only on the first sync and only for identical names. Names must already be unique per device.
- [The token in `localStorage` could be read by injected script] → the app has no third-party scripts, and the token only grants access to this user's finance data. The usual XSS hygiene applies.
- [A large first upload (thousands of records)] → it is batched in 500s and resumable thanks to the outbox.
- [Sign-in from the iOS Home Screen app returns to the wrong context] → the handoff via `state` works wherever the callback lands. Task 0.1 proves it on a real iPhone before anything else is built.
- [Google blocks sign-in inside some embedded browsers] → the app uses `window.open` from Safari's own engine, not a third-party webview. The prototype checks Google and Microsoft on iOS.
- [Someone guesses a `state` and claims another user's token] → the 256-bit random value is single use and expires in 2 minutes.

## Migration Plan

- Dexie version 3 adds `outbox` and `syncState` with no upgrade callback.
- A spec opens a version-2 database written the way the current app writes it, upgrades it, and checks that every expense, category and settings row is byte-identical and that the new tables are empty.
- Rollback: an older app opening a version-3 database fails with a `VersionError`, so rollback must ship a build that keeps version 3 in its schema (tables unused). This is recorded in the README release notes.
