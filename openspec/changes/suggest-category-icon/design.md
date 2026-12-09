# Design

## Context

- From `rework-category-picker-and-settings` (not archived yet):
  - `core/db/category-icons.ts` defines `CATEGORY_ICONS` (48 emoji), `isCategoryIcon()` (a value is valid only if it is in that list) and `categoryBadge()` (falls back to the first letter);
  - the category sheet keeps the name and the selected icon in signals and saves through `CategoryRepository.add()` / `setIcon()`.
- Checked packages:
  - `emojibase-data@18` has `uk`, `ru` and `en` `compact.json`: 1,958 emoji each, about 100 KB gzip per locale, with a `label` and `tags`. For example, ☕ has the uk tags "кава, кафе, чай…".
  - `emoji-picker-element@1.30` is a framework-free web component. It stores its data in its own IndexedDB and works offline after the first load. It reads `emoji-picker-element-data`, which has `uk/cldr/data.json` (about 550 KB raw). The library ships no Ukrainian UI translation; its built-in English UI matches the app's English UI.
- A naive keyword match on this data is ambiguous for common words: "кіт" gives 13 emoji (mostly cat faces), "спорт" gives 77, "ліки" gives 💉 and 💊. Ranking and a built-in override list are therefore needed (decision 4).
- Constraints: offline-first, $0, iPhone Safari PWA, and user data must stay intact.

## Goals / Non-Goals

**Goals:**
- Any standard emoji can be a category icon.
- The suggestion is synchronous once its data is loaded: under 5 ms per keystroke on an iPhone.
- The emoji data costs nothing on app start. It loads only when the category sheet opens.

**Non-Goals:**
- Semantic understanding ("Обід" → 🍔 without any keyword). That is for a later, optional on-device model change.
- Custom images or stickers as icons.
- Automatically adding icons to existing categories.
- Translating the picker UI into Ukrainian (the app's UI is English).

## Decisions

### 1. Validating stored icons
`isCategoryIcon(v)` becomes: a string of at most 16 UTF-16 units that `Intl.Segmenter` splits into exactly one grapheme, and that grapheme matches `\p{RGI_Emoji}` (with the `v` flag), or, on older engines, `\p{Extended_Pictographic}`. It no longer checks against a list, so it stays synchronous and needs no data. All 48 old icons pass (a unit test checks this). `categoryBadge()` keeps its letter fallback for anything else.
- *Alternative: check against the loaded emoji dataset.* Rejected: it needs async data in the render path of the tiles.

### 2. Full picker: `emoji-picker-element`
- It is a web component wrapped in an `EmojiPicker` component that replaces the quick grid inside the category sheet when "All emoji" is tapped, with a "Back" button. It is not a second bottom sheet, because opening one closes the category sheet. The component registers `CUSTOM_ELEMENTS_SCHEMA` and imports the library dynamically, so it is in a lazy chunk.
- `dataSource` is `/emoji/picker-uk.json`, copied at build time from `emoji-picker-element-data/uk/cldr/data.json`. It is never the jsDelivr default, so nothing depends on a CDN.
- The library hides emoji the device cannot render by itself.
- The library writes to its own IndexedDB database. That database is separate from the app's Dexie database, which it never touches.
- *Alternatives:*
  - emoji-mart: heavier, and its offline data needs extra work.
  - Our own grid of about 1,900: a lot of UI work for search, tabs and lazy rendering.

### 3. Suggestion index generated at build time
- `scripts/build-emoji-index.mjs` reads `emojibase-data` `{uk,ru,en}/compact.json` (a devDependency) and writes `public/emoji/suggest-index.json`.
- Each entry holds the emoji, the normalised words of its label and its tags, and its group.
- It drops skin-tone variants, gendered and direction ZWJ variants (♂, ♀, ➡), regional indicator letters and component emoji. That leaves about 1,400 emoji and roughly 150–250 KB raw.
- The script runs as part of `prebuild` and `pretest`. The output is committed, so a fresh clone builds without the network.

### 4. Matching and ranking
- Normalise: `toLocaleLowerCase('uk')`, `ё→е`, remove `'`, `’` and `ʼ`, and split on `[^\p{L}\p{N}]+`.
- Go through the name's words in order, and for each word through the sources in order. The first source with a hit wins.
  1. **Own categories:** another non-deleted category with a valid icon, where one of its words and this word share a prefix of 4 or more letters, or match exactly if shorter. If several match, the most recently updated wins.
  2. **Built-in list** (`category-icon-keywords.ts`, `Record<emoji, stems[]>`, shipped with the category settings page, not the main bundle): spending words and brands, plus overrides for ambiguous data words ("кіт" → 🐈, "спорт" → 💪, "ліки" → 💊, "одяг" → 👕, "продукт" → 🛒). Stems have at least 3 letters, and short tokens ("gym", "tv", "атб") match only as whole words.
  3. **Index:** a word scores 3 for an exact label word, 2 for a label prefix or an exact tag, and 1 for a tag prefix. Each language counts once, with its best score for the emoji, and the languages add up, so languages that agree win and an emoji that repeats a word in many tags does not. Ties go to emoji outside the "smileys & people" group, then to the lowest emoji `order`. A word must have at least 3 letters to match by prefix.
  4. **Typos:** only for name words of 5 or more letters. Damerau-Levenshtein distance ≤ 1 against the words of sources 2 and 3, scored like source 3. Candidates are pre-filtered by first letter and length ±1 to stay fast.
- If no word hits in any source, there is no suggestion.
- *Alternative: score the whole name and pick the best overall.* Rejected: "first word wins" is predictable and testable.

### 5. Loading and offline
- The category sheet starts loading the index when it opens. Until it has loaded, or if loading fails, sources 1 and 2 still work, and nothing blocks the sheet.
- The index is loaded once per app session and kept in memory, which is about 1 MB parsed.
- `ngsw-config.json` gets a new asset group `emoji` (`/emoji/*.json`, `installMode: prefetch`), so both JSON files are cached when the service worker installs. That makes them offline-ready even before the user first opens the sheet.

### 6. Sheet behaviour
- Add mode: a `userPicked` flag. While it is false, every name change sets `icon` to the suggestion. Any pick, including "No icon" and a pick from the full picker, sets it to true.
- Edit mode: a `computed` suggestion, shown only if the stored icon is not valid. It excludes the category being edited from source 1. A "Use" button selects the suggestion. Edit mode never changes `icon` by itself.
- The quick grid keeps the 48 popular emoji. A selected icon that is not in the grid is shown as an extra first tile, so the current choice is always visible.

## Risks / Trade-offs

- [The keyword data gives a silly match, e.g. "одяг" → 👣] → the built-in overrides cover the common cases, a table test pins down 40 or more real names, and the user can always change the icon.
- [iOS cannot draw a newer emoji that was saved on another device] → for now icons are only stored on this device. When backend sync arrives, the picker's support check helps, and `categoryBadge` could fall back to the letter. Recorded as an open question for the sync change.
- [Bundle and download size] → the main bundle grows only by the emoji check (under 2 KB); the built-in list (about 13 KB) is in the category settings chunk. The picker and the index are lazy and prefetched by the service worker in the background, about 200 KB gzip in total.
- [A second IndexedDB database on the device] → it belongs to the library and holds only emoji data. Clearing it loses nothing of the user's.
- [`\p{RGI_Emoji}` is not supported on an old engine] → fall back to `\p{Extended_Pictographic}` plus the one-grapheme check.

## Migration Plan

No schema change and no Dexie version: the `icon` field keeps its name, type and meaning, and only the set of accepted values grows. Old rows (with an icon from the 48, or with none) are read unchanged; a spec opens them through the new code. Rollback: the previous version's `isCategoryIcon` would treat new icons outside the 48 as invalid and show the first letter. The data is not lost, and re-deploying restores them.
