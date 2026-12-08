# Proposal

## Why

With many categories the pills on the entry screen wrap into several rows, push the keypad down and make the right one hard to find. The Settings screen has grown into one long list (Budget, Frozen money, Security, Categories), so a single setting takes scrolling to reach.

## What Changes

- The entry screen shows at most 8 category tiles in a 4-column grid: each tile has an icon above the name. With more than 8 categories, it shows the 7 most used ones plus a "More" tile.
- "More" opens a sheet with every category as an icon tile and a search field. Tapping a category there saves the expense, just like a tile on the screen.
- Each category can have an icon, an emoji picked from a fixed set in its sheet in Settings. A category without an icon shows the first letter of its name. New installs seed the default categories with icons.
- Settings becomes a short main list of sections: Budget, Categories, Frozen money (only when Frozen categories exist) and Security. Each row shows a summary and opens its own page with a back control to Settings.
- The home prompts to set the balance or the daily share open the Budget page directly.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `expense-entry`: saving with one tap now uses icon tiles with favourites and a "More" sheet; home prompts open the Budget page.
- `expense-categories`: which categories the entry screen offers and in what order; categories get an optional icon.
- `category-management`: categories are managed on their own page; picking an icon.
- `budget-settings`: the Settings screen becomes a list of sections that open their own pages.
- `frozen-money`: Return now lives on the Frozen money page.
- `app-lock`: the lock controls now live on the Security page.

## Impact

- Frontend only; no backend changes.
- Stored data: categories get one new optional field, `icon`, which is not indexed. That needs no new Dexie version. Old rows without it keep working and show a letter. Favourites are worked out from existing expenses, so nothing new is stored for them. No field is removed, renamed or rewritten.
- Code:
  - the category grid component, the entry page and a new "all categories" sheet;
  - the category sheet (icon picker);
  - the category repository: seeding and `setIcon`;
  - the settings page splits into a main page and four section pages under `/settings/...` routes;
  - home prompt links.
- Tests: entry-screen and settings specs are updated. A new spec opens categories saved by the previous version.
