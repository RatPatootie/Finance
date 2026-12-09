# Proposal

## Why

`add-sync-api` gives each user a server copy, but the app does not use it yet. Users need their data backed up automatically, and the same data on a second device, without giving up offline-first: the app must keep working, and stay fast, with no network at all.

## What Changes

- **Data page → "Sign in to sync"** signs in through the server's Microsoft or Google sign-in and returns to the app. Signing out stops syncing and keeps all data on the phone.
- **Background sync** while signed in:
  - every local change is queued and pushed;
  - server changes are pulled and merged by last write wins;
  - it runs on app start, when the app comes back to the foreground, when the network returns, a few seconds after a change, and on "Sync now".
- The UI never waits for sync. Expense entry, editing and the budget work exactly as before, offline or online.
- **Status on the Data page:** "Synced 2 min ago", "Syncing…", "Offline · 3 changes waiting", "Server is waking up…", "Sign-in expired · Sign in".
- **First sync on a device that already has data:**
  - everything local is uploaded;
  - categories with the same name on both sides are merged into one, and their expenses move to it, so a second phone does not end up with two "Food" categories.

## Capabilities

### New Capabilities

- `data-sync`: the app side of syncing: signing in, queueing changes, merging, and showing status.

### Modified Capabilities

None. Entry, categories and the budget keep their behaviour; the existing "stored offline and synced later" requirements are now fulfilled rather than changed.

## Impact

- Frontend only. It depends on the deployed `add-sync-api`.
- Stored user data:
  - **New Dexie version 3** adds two tables, `outbox` (queued changes) and `syncState` (cursor and last sync). Both are additive; existing tables and rows are untouched, and the upgrade has no callback.
  - The first-sync category merge rewrites `categoryId` on some local expenses and soft-deletes duplicate categories. It uses the same mechanism as the existing "remove a category with expenses moves them" requirement, with new `updatedAt` values.
- Code:
  - `core/sync/` (auth token, API client, outbox hooks, the sync engine, the merge);
  - an `/auth/callback` route;
  - Data page rows;
  - the environment config `apiBaseUrl`.
- The token is stored in `localStorage`.
- Depends on `add-storage-persistence` (Data page) and `add-sync-api`. Any change that adds a synced table later (e.g. `add-recurring-expenses`) must register it with the sync engine.
