# Proposal

## Why

All user data lives only in IndexedDB on the phone. Safari may clear a website's storage when the site has not been used for a while, unless the storage is marked persistent or the app runs from the Home Screen. Today the app neither asks for persistent storage nor tells the user whether their data is at risk.

## What Changes

- On every launch the app checks whether its storage is persistent. If it is not, the app asks the browser to make it persistent. This shows no prompt in Safari, and the app does not retry a refusal more than once per launch.
- A new **Data** section in Settings, always shown, with a summary of "Protected" or "At risk". Its page shows:
  - storage protection: Protected or At risk, and why (for example, not opened from the Home Screen);
  - whether the app runs from the Home Screen, with a short hint on how to add it if it does not;
  - storage used, from the browser's estimate (for example "1.2 MB");
  - how many expenses and categories are stored.
- The Data page is where later changes (backup, Excel export) add their rows.

## Capabilities

### New Capabilities

- `data-storage`: keeping the on-device data from being cleared, and showing the user its state.

### Modified Capabilities

- `budget-settings`: the Settings screen lists a Data section with its summary.

## Impact

- Frontend only; no backend changes.
- Stored user data: not touched. The app only reads counts and asks the browser for persistence. No schema change.
- Code:
  - a new `core/storage/storage-status.ts` service that wraps `navigator.storage` and `display-mode`;
  - an app start hook;
  - `features/settings/data/data-settings.page.*`, a `settings/data` route, and the Settings section list.
- `add-backup-restore` and `add-excel-export` add rows to this Data page, so apply this change first.
