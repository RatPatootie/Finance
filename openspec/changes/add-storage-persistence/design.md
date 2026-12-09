# Design

## Context

- Settings is already a list of sections (`settings.page.ts`, a `sections()` signal), and each section has a lazy route under `/settings/...` (`app.routes.ts`).
- WebKit can clear a site's script-writable storage (including IndexedDB) after 7 days without user interaction, unless it is a Home Screen web app. `navigator.storage.persist()` is available in Safari 15.2+, which decides without a prompt.

## Goals / Non-Goals

**Goals:** ask for persistence quietly; explain the risk in plain words; give later Data features one place to live.

**Non-Goals:** backups and export (separate changes); nagging banners on the home screen.

## Decisions

1. **`StorageStatus` service (root):**
   - methods `ensurePersisted()`, `persisted()`, `standalone()` (`matchMedia('(display-mode: standalone)')` or `navigator.standalone`), and `estimate()`;
   - every call is guarded, so a missing API resolves to `false` or `undefined` and never throws.
2. **When to ask:** `ensurePersisted()` runs from an `APP_INITIALIZER`-style `provideAppInitializer`, without awaiting it, so start-up never waits. It asks at most once per launch.
   - *Alternative: ask only after the first expense.* Rejected: it adds state and buys nothing, since Safari does not prompt.
3. **"Protected"** means `persisted() || standalone()`. On iOS, Home Screen apps are exempt from the 7-day clearing even when `persisted()` is false.
4. **Counts:** `db.expenses.where('[isDeleted+date]')` with `isDeleted = 0` and `.count()`; categories from the repository's active list.
5. **Formatting:** bytes are shown in decimal units with one decimal place ("1.2 MB", "850 KB"), using the existing number formatting helpers in `core/money` if they fit, or a small `formatBytes` helper with unit tests.

## Risks / Trade-offs

- [Browsers report different results for `persisted()`] → the page explains the state, it does not promise safety, and it points to backups.
- [The `standalone` detection is wrong in some in-app browsers] → this only affects the label, never the data.

## Migration Plan

No stored data changes. Rollback removes the page and the initializer.
