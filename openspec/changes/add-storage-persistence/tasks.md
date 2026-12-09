# Tasks

## 1. Storage status

- [ ] 1.1 Add `core/storage/storage-status.ts` with guarded `ensurePersisted`, `persisted`, `standalone` and `estimate`. Verify with unit tests that mock `navigator.storage` for each case: not persistent, already persistent, refused, and the API missing (no throw).
- [ ] 1.2 Add `formatBytes` and verify its unit tests (0 → "0 B", 850 000 → "850 KB", 1 200 000 → "1.2 MB", undefined → "Unknown").
- [ ] 1.3 Call `ensurePersisted()` without awaiting from `provideAppInitializer` in `app.config.ts`. Verify with a spec that start-up does not wait for it and that it asks exactly once.

## 2. Data page

- [ ] 2.1 Add `features/settings/data/data-settings.page.*` and the `settings/data` route, built from the shared settings header and styles. Verify with specs for "Protected from the Home Screen", "At risk in the browser", "Counts and usage", "Usage unknown" and "Empty app".
- [ ] 2.2 Add the Data section (summary "Protected" / "At risk") to `settings.page.ts`. Verify by updating `settings.page.spec.ts` for "Open settings from home", "Summaries" and "Open the Data page".
- [ ] 2.3 Check it in the dev preview at 375px in light and dark themes, in a browser tab and in standalone emulation. Verify that the hint text is readable and the app works offline.

## 3. Integration

- [ ] 3.1 Run `ng test` and `ng build`. Verify that both pass.
