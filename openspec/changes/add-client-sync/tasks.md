# Tasks

## 0. Sign-in prototype on iPhone (do first)

- [ ] 0.1 Build a throwaway prototype of the sign-in from design 6a against the deployed `add-sync-api`, including its handoff endpoints. Test it from the Home Screen app on a real iPhone with Google and with Microsoft, covering: the sign-in completes, the window is closed early, and the app is in the background during sign-in. Verify by writing in the PR which path delivered the token (direct, `postMessage` or the server handoff) on each try. If none worked, stop and revise design 6a before continuing.

## 1. Schema

- [ ] 1.1 Add Dexie version 3 with the `outbox` and `syncState` tables. Verify with a spec that opens a version-2 database written like the current app (expenses including deleted, categories with and without type and icon, settings), upgrades it, and checks the rows are unchanged and the new tables are empty.

## 2. Auth

- [ ] 2.1 Add `SyncAuth` (storage, sign-in URL with `state`, refresh, sign-out) and `apiBaseUrl` in the environments. Verify with unit tests for the URL building, the stored state, and refresh success and 401.
- [ ] 2.2 Add the `/auth/callback` route with path (a) (save directly when `state` matches) and path (b) (server handoff, `postMessage` to the opener, then "return to Finance"). Verify with specs for both paths and for a missing or invalid hash changing nothing.
- [ ] 2.3 Add the waiting side: an origin- and `state`-checked `message` listener, claim polling every 2 s and on visibility, and a 2-minute timeout. Verify with specs using fake timers for "Sign in from the Home Screen app on iPhone" (the token via claim), "Sign-in window closed" and "Result cannot be handed back".
- [ ] 2.4 Make sync off by default: with no `finance.sync` entry, nothing starts. Verify with specs for "Fresh install" and "Upgrade from a version without sync" (a fetch spy records zero calls to `apiBaseUrl`), and "Turning sync off again".
- [ ] 2.5 Keep sync independent of the lock: start the engine only after unlock, and keep lock data out of push. Verify with specs for "Returning from sign-in while locked", "Lock changes keep sync", "Sign out keeps the lock" and "No lock data on the server".

## 3. Queue

- [ ] 3.1 Add Dexie hooks that enqueue in the same transaction, skipped for `sync`-tagged transactions and while signed out. Verify with specs: adding, editing or deleting an expense or a category, a settings change, and a backup restore all enqueue; pulled writes do not ("No echo"); signed out, nothing is queued.
- [ ] 3.2 Enqueue everything at sign-in. Verify with a spec that all existing rows are queued once.

## 4. Engine

- [ ] 4.1 Add the API client: push and pull, the `X-ZUMO-AUTH` header, 401, 503 and `Retry-After` handling, and a timeout. Verify with unit tests against a fake fetch.
- [ ] 4.2 Add push: batches of 500, current rows read at push time, and outbox removal only when `queuedAt` is unchanged. Verify with specs for "Back online", "Push fails halfway" and an edit made during the push staying queued.
- [ ] 4.3 Add pull: pages, last write wins against local rows, the cursor stored per page, and a `sync` tag. Verify with specs for "Expense from another phone", "Newer local edit wins", "Deletion from another phone" and "No echo".
- [ ] 4.4 Add the first-sync category dedupe. Verify with specs for "Second phone with default categories" and "Different names are kept", checking that moved expenses get a new `updatedAt` and are queued.
- [ ] 4.5 Add the triggers, the single-run lock, backoff and "Sync now". Verify with specs using fake timers for "Server down" (the backoff sequence capped at 15 min), "Sync now" resetting the delay, and the online and visibility triggers.

## 5. UI

- [ ] 5.1 Add the Data page rows: status, account, "Sign in to sync", "Sync now" and "Sign out". Verify with specs for "Last success", "Signed out", "Offline entry" (a count of 3), "Server waking up" (waking after 5 s), "Sign-in expired" and "Sign out keeps data".
- [ ] 5.2 Check that entry, editing and the home budget never await sync. Verify with a spec in which a never-resolving fetch still lets an expense save and show instantly.

## 6. End to end

- [ ] 6.1 Run against a local API (Development auth handler) with two browser profiles: add, edit and delete on one, sync both, and compare. Verify the result with screenshots in the PR.
- [ ] 6.2 Test on iPhone with the deployed API: sign in, go offline, add 3 expenses, come back online, and check the second device. Verify with notes in the PR.
- [ ] 6.3 Run `ng test` and `ng build`. Verify that both pass.
