# Tasks

## 1. Category icons (data)

- [x] 1.1 Add `icon?: string` to `Category` in `core/db/models.ts`, with a comment that old rows have none
- [x] 1.2 Add `core/db/category-icons.ts` with the fixed emoji palette, the default icons and `categoryBadge(c)` (the icon or the upper-cased first letter)
- [x] 1.3 Seed the default categories with icons on new devices only
- [x] 1.4 Let `CategoryRepository` save an icon with add and edit: validated against the palette, `undefined` removes it, `updatedAt` bumped, other fields kept
- [x] 1.5 Unit tests:
  - `categoryBadge`;
  - seeding with icons;
  - setting, changing and removing an icon;
  - unknown icon ignored
- [x] 1.6 Old-data spec: open a database written by the previous version (categories without icons, with expenses), check nothing changes, letters are shown, and editing one adds the icon and keeps type, budget switch, sort order and expenses

## 2. Entry screen tiles

- [x] 2.1 Add `ExpenseRepository.since(dateKey)` live query (indexed date range) with a test
- [x] 2.2 Add pure `pickTiles(categories, expenses, today)`. Unit tests:
  - ≤ 8 shows all;
  - exactly 8;
  - more than 8 shows the top 7 in sort order;
  - ties;
  - no expenses;
  - expenses older than 60 days and deleted ones not counted;
  - the 60-day boundary across a month end
- [x] 2.3 Rework `CategoryGrid` into a 4-column tile grid:
  - icon or letter above the name;
  - snowflake on frozen tiles;
  - inactive look;
  - optional "More" tile that emits `more` and is always active
- [x] 2.4 Add `AllCategoriesSheet`:
  - every offered category as tiles;
  - a search field (trimmed, case-insensitive);
  - "No categories found";
  - no management controls;
  - returns the picked id
- [x] 2.5 Wire the entry page: show `pickTiles`, open the sheet from "More", and save a picked id through the existing `onCategory` path. Closing keeps the amount
- [x] 2.6 Update the entry specs:
  - save in three taps;
  - inactive before typing;
  - double tap;
  - save from the sheet;
  - search;
  - close keeps the amount;
  - hidden category not offered anywhere

## 3. Category icon in Settings

- [x] 3.1 Add the icon picker to `CategorySheet` (palette grid plus "No icon"), prefilled with the current icon, for add and edit
- [x] 3.2 Show the icon or letter in the Categories list rows
- [x] 3.3 Specs: pick for new, add to old, remove, cancel keeps

## 4. Settings sections

- [x] 4.1 Add child routes `/settings`, `/settings/budget`, `/settings/categories`, `/settings/frozen`, `/settings/security` (lazy loaded)
- [x] 4.2 Move the Budget, Categories, Frozen money and Security parts of `SettingsPage` into their own page components, each with a back button to `/settings`; keep rows, sheets, notes and test ids
- [x] 4.3 Make `SettingsPage` the section list with summaries:
  - balance or "Not set";
  - category count;
  - frozen total, only when Frozen categories exist;
  - lock On/Off
- [x] 4.4 Share header and list styles so each page stays under the style budget
- [x] 4.5 Point the home balance and share prompts to `/settings/budget`
- [x] 4.6 Split and update the settings, security, categories and home specs:
  - summaries;
  - opening each page;
  - back;
  - no Frozen section without Frozen categories;
  - prompts open Budget

## 5. Check and document

- [x] 5.1 Run `ng test` and the prod build; no new warnings
- [x] 5.2 Check on port 8081 with scratch data only:
  - 12 categories show 7 tiles + More;
  - search;
  - saving from the sheet;
  - icons;
  - Settings pages and reload on `/settings/budget`;
  - light and dark themes;
  - works offline
- [x] 5.3 Update the README feature list
