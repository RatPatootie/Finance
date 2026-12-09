# Tasks

## 1. Any emoji as an icon

- [x] 1.1 Rewrite `isCategoryIcon()` in `core/db/category-icons.ts` to accept any single RGI emoji grapheme, with a `\p{Extended_Pictographic}` fallback. Verify with unit tests: all 48 old icons pass; ZWJ, flag and skin-tone emoji pass; "abc", two emoji, an empty string, `null` and a number fail.
- [x] 1.2 Add a spec in the style of `old-categories.spec.ts`: write categories the way the previous version did (icons from the 48, no icon, and an invalid "abc"), open them with the new code, and check that every row is unchanged and that `categoryBadge` shows the icon or the first letter. Verify that `ng test` passes.

## 2. Emoji data and the suggestion index

- [x] 2.1 Add `emoji-picker-element` (dependency) plus `emojibase-data` and `emoji-picker-element-data` (devDependencies). Verify that `npm ci` succeeds offline from the lockfile cache.
- [x] 2.2 Write `scripts/build-emoji-index.mjs`: it writes `public/emoji/suggest-index.json` (uk, ru and en words per emoji, with variants filtered out) and copies `public/emoji/picker-uk.json`. Hook it into `prebuild` and `pretest` and commit the output. Verify that running it twice gives byte-identical files and that the index has about 1,700 entries (1,721 with emojibase-data 18: country flags make up most of the rest) with no skin-tone variants.
- [x] 2.3 Add an `emoji` asset group (`/emoji/*.json`, prefetch) to `ngsw-config.json`. Verify after `ng build` that `ngsw.json` lists both files.

## 3. Matcher

- [x] 3.1 Add `category-icon-keywords.ts`: the built-in list of spending words and brands in Ukrainian, Russian and English, and the overrides for ambiguous data words (кіт, собак, спорт, ліки, одяг, продукт, …). Verify with a unit test that every key passes `isCategoryIcon` and that every stem has at least 3 letters, except the whole-word list.
- [x] 3.2 Implement `normalizeWords()` and the index scoring (label or tag, exact or prefix, the sum across languages, and the tie-breaks). Verify with unit tests on a small fixture index, including the tie-break against smileys.
- [x] 3.3 Implement the typo source (Damerau-Levenshtein ≤ 1, words of 5 or more letters, pre-filter by first letter and length). Verify with unit tests: "аптекп" → 💊, "Кафа" gets no typo match, and a transposition such as "ліик" counts as a short word, so there is no match.
- [x] 3.4 Implement `suggestIcon(name, ownCategories, index?)` with the source order and first-word-wins rule. Verify with unit tests for every scenario of "Suggesting an icon from the category name", including "Own category wins", "Deleted categories are ignored" and "Emoji data not loaded yet" (no index).
- [x] 3.5 Add a table test of 40+ real names against the real generated index ("Продукти" 🛒, "Бензин" ⛽, "Аптека" 💊, "Комуналка" 💡, "Суші" 🍣, "Кіт" 🐈, "Спортзал" 💪, "Подарунки" 🎁, "Пиво" 🍺, "Квіти" 💐, "Школа" 🏫, "Coffee" ☕, "Такси" 🚕, …) and 5 names that must not match. Also measure that 1,000 calls take under 500 ms in the test runner. Verify that `ng test` passes.

## 4. Category sheet

- [x] 4.1 Load the index when the sheet opens (once per session, failures ignored), and pass the non-deleted categories, minus the one being edited. Verify with a spec that the sheet works and suggests from the built-in list when the index request fails.
- [x] 4.2 Add mode: the icon follows the suggestion until the user picks. Verify with specs for "Icon follows the name", "Icon updates while typing", "No match clears the suggestion", "User's pick wins", "User chose no icon" and "Saving a suggested icon" (the stored row has the icon).
- [x] 4.3 Edit mode: the "Suggested: <emoji> · Use" row (`data-testid="icon-suggestion"`, with an accessible label). Verify with specs for "Old category without an icon", "Using the suggestion", "Ignoring the suggestion", "Category already has an icon", "A category does not suggest from itself" and "Renaming suggests for the new name".
- [x] 4.4 Show a selected icon that is not in the quick grid as an extra first tile. Verify with a spec that a category with 🍣 shows 🍣 selected.

## 5. Full picker

- [x] 5.1 Add an `EmojiPicker` component, shown in place of the quick grid inside the category sheet, with `<emoji-picker>` (dynamic import, `dataSource="/emoji/picker-uk.json"`, sized for the bottom sheet, light and dark theme), opened from the "All emoji" button. Picking an emoji closes it and selects the emoji. Verify with specs for "Pick an emoji outside the quick grid" and "Search finds nothing" (the picker emits nothing; the icon is unchanged).
- [x] 5.2 Check it in the dev preview at 375px: search "суші" finds 🍣, the tabs scroll, it works in the dark theme, and it still opens and searches with DevTools offline after one online load. Verify with screenshots in the PR.

## 6. Integration

- [x] 6.1 Run the full frontend test suite and `ng build`. Verify that both pass, that the main bundle grows by less than 15 KB, and that the picker and the index are in lazy chunks or assets.

## Workflow follow-up

- Apply only after `rework-category-picker-and-settings` is implemented and archived: this change's MODIFIED requirement "Choosing a category icon" is added by that change.
- Later, an optional change: an on-device semantic model for names that no keyword matches.
- Archive the change after review.
