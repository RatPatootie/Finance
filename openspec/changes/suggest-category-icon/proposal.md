# Proposal

## Why

Since `rework-category-picker-and-settings`, a category can have an icon, but only one of 48 fixed emoji, and the user has to look through them by hand. 48 is too few for real categories (sushi, a cat, Poland, a dentist…). Most names already say which icon fits ("Кава" → ☕, "Bolt" → 🚕), so the app can pick it and leave the picker for corrections.

## What Changes

- **Any emoji as an icon.** The category sheet keeps the quick grid of popular emoji and adds "All emoji". That opens a full picker with every standard emoji (about 1,900): category tabs, search in Ukrainian, and recently used. Emoji the device cannot draw are hidden.
- **The app suggests an icon from the name**, offline, from these sources in order:
  1. the user's own categories that already have an icon ("Кава" has 🍰 → "Кава вдома" suggests 🍰);
  2. a built-in list of spending words that the general emoji data lacks ("АТБ" → 🛒, "комуналка" → 💡, "Bolt" → 🚕);
  3. the emoji names and keywords from the open emojibase data in Ukrainian, Russian and English ("ліки" → 💊, "кава" → ☕);
  4. the same with one typo forgiven, for longer words ("кафа" → ☕ is not matched, it is too short; "аптекп" → 💊 is matched).
  A name with no match gets no suggestion, and the category shows its first letter as today.
- **Adding a category:** the suggested icon is selected as the user types, until they pick an icon or "No icon" themselves.
- **Editing a category without an icon:** the sheet shows the suggestion with a "Use" button and changes nothing unless it is tapped. A category that already has an icon is never changed by a suggestion.
- No AI model and no network calls. A semantic on-device model can be a separate, optional change later if this is not enough.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `category-management`:
  - choosing an icon is no longer limited to a fixed set (the full picker);
  - the sheet suggests an icon from the name when adding a category, and when editing one without an icon.

## Impact

- Frontend only; no backend changes.
- Stored user data:
  - The category's existing optional `icon` field may now hold any single emoji, not just one of the 48. It is the same field with the same meaning, so there is no new Dexie version and no upgrade.
  - Icons saved by the previous version are all among the 48 and stay valid.
  - Reading stays defensive: a stored value that is not a single emoji shows the first letter.
- New: the picker library keeps its emoji data in **its own IndexedDB database**, separate from the app's database and never touching user data.
- Dependencies:
  - runtime: `emoji-picker-element` (a web component, about 40 KB);
  - data:
    - `emoji-picker-element-data` (Ukrainian, about 550 KB raw, about 100 KB gzip), self-hosted rather than the default CDN;
    - a suggestion index that a build script generates from `emojibase-data` (a dev dependency; Ukrainian, Russian and English words, a few hundred KB raw).
  - Both data files are lazy-loaded when the category sheet opens. The service worker prefetches them, so they work offline after install.
- Code:
  - `core/db/category-icons.ts` (icon validation, `suggestIcon`);
  - a keyword table and the index build script;
  - the category sheet with its new "All emoji" picker sheet;
  - `ngsw-config.json`.
- Depends on `rework-category-picker-and-settings`, which adds icons and the picker. Apply this change after that one.
