# Design

## Context

- **Entry screen.** The entry screen (`features/expense-entry`) renders `CategoryGrid`, which shows every category from `CategoryRepository.forEntry` as a wrapping pill: Normal categories first, then Frozen.
- **Settings.** `SettingsPage` (214 lines) holds four sections in one template, plus all their sheet handlers, under the single `/settings` route.
- **Stored categories.** Categories are stored in Dexie table `categories` (indexes `id, sortOrder, updatedAt`).
- **User data.** The app has real users whose data exists only on their phones, so stored rows must stay readable and unchanged unless the user edits them.

## Goals / Non-Goals

**Goals:**
- Taking an expense stays at 2–3 taps for the categories people use most.
- No new Dexie version.
- No rewrite of existing rows.
- Settings pages reachable by URL.

**Non-Goals:**
- Reordering categories by drag.
- User-pinned favourites.
- Custom icon upload.
- Syncing icons to the backend. The backend does not sync categories yet; when it does, `icon` is just another optional column.

## Decisions

1. **Icon is an optional emoji string on `Category` (`icon?: string`).**
   - It is not indexed, so Dexie needs no new version, and old rows read as `undefined` → letter fallback.
   - Writes happen only when the user saves the category sheet: `CategoryRepository.update(id, { name, inDailyBudget, icon })`, or `setIcon` next to `rename`. Either way it bumps `updatedAt` with `nextTimestamp`.
   - `icon: undefined` is written as a missing key (spread without it), not `null`.
   - *Alternatives:* SVG icon names (needs an icon set and a mapping table); colours (less recognisable).
   - Emoji render natively on iPhone and cost nothing.

2. **Fixed emoji palette** of about 40 entries in `core/db/category-icons.ts`, grouped loosely (food, transport, home, health, fun, money).
   - Defaults seeded on new devices: Food 🍔, Transport 🚌, Health 💊, Shopping 🛍️, Fun 🎉.
   - Existing users' defaults are not touched (protect-user-data); they can pick icons themselves.
   - *Alternative:* a display-only name→emoji guess. Rejected: a renamed category would show a wrong icon.

3. **Most used = pure function** `pickTiles(categories, expenses, today): { tiles, hasMore }` in `features/expense-entry/category-tiles.ts`.
   - It counts non-deleted expenses dated in `[today − 59, today]` (Kyiv date keys) per category.
   - It takes the top 7 by count, ties broken by position in `forEntry`. It then fills up to 7 from `forEntry` order and re-sorts the chosen 7 by `forEntry` order, so tiles don't jump around between saves.
   - With ≤ 8 categories it returns all of them and `hasMore = false`.
   - Expenses come from a new `ExpenseRepository.since(dateKey)` live query. It is cheap: an indexed `date` range.

4. **"More" sheet** is a `MatBottomSheet` (`all-categories.sheet`), like the other sheets.
   - It shows the same tile component and a text input. The input uses the system keyboard, which is fine for search.
   - It returns the picked id. The entry page then runs the same `onCategory(id)` path, so the double-tap guard and the zero-amount check are shared.
   - The input is not autofocused, so the keyboard doesn't cover the grid on open.

5. **Tile component.** `CategoryGrid` becomes a 4-column CSS grid of tiles:
   - each tile is 64px tall, with the icon (24px) or letter badge above a single-line, ellipsized name;
   - it accepts an optional `more` flag to append the "More" tile and emits `more`;
   - frozen tiles keep the snowflake;
   - the touch target is at least 44px.

6. **Settings split into child routes** under `/settings`:
   - `''` → `SettingsPage` (section list with summaries);
   - `budget`, `categories`, `frozen`, `security` → new page components that take over the existing template parts and handlers;
   - each section page has a header back button to `/settings`;
   - shared header/list styles move to one `settings-shared.scss` (or a small `SettingsHeader` component) to avoid copying CSS into four files and to stay under the component style budget;
   - home prompts navigate to `/settings/budget`.
   - *Alternative:* expandable sections on one page. Rejected by the user.

## Risks / Trade-offs

- **Deep links.** Reloading on `/settings/budget` needs the host's SPA fallback. `/settings` already reloads fine, so the existing navigation fallback covers it. We'll check in the prod build on 8081.
- **Tiles that shift.** Favourites changing after a save could move tiles under the user's thumb. Mitigation: tiles keep sort order, and the set only changes when the counts cross over.
- **Emoji look different.** Emoji render differently on Android/Windows. Acceptable: the app targets iPhone.
- **Strict mode and sheet results.** A blank icon could be saved by a stale sheet result. Mitigation: the repository validates `icon` against the palette and ignores unknown values.

## Migration Plan

- **No schema change.** `categories` keeps `version(2)`; `icon` is an unindexed optional property.
- **No upgrade callback.** Old rows are not rewritten.
- **Seeding.** Only new installs, which have no categories yet, get icons on the defaults.
- **Old-data test.** A spec opens a database written by the previous version (categories without `icon`, with expenses). It checks that:
  - the picker shows letters;
  - nothing in the stored rows changes;
  - editing one category adds `icon` while keeping `type`, `inDailyBudget`, `sortOrder` and its expenses.
- **Rollback.** The previous build ignores the extra `icon` key, so going back is safe.
