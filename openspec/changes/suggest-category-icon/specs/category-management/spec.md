# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing a category icon
The category sheet SHALL offer a quick grid of popular emoji, an "All emoji" picker with every standard emoji the device can display, and a "No icon" choice, both when adding and when editing. Saving SHALL store the chosen icon, or none, and SHALL give the category a new updated-at timestamp. Cancelling SHALL change nothing.

#### Scenario: Pick an icon for a new category
- **WHEN** the user adds "Coffee", picks ☕ and saves
- **THEN** "Coffee" is stored with the icon ☕ and its tile shows ☕

#### Scenario: Give an old category an icon
- **GIVEN** "Taxi" has no icon
- **WHEN** the user opens "Taxi", picks 🚕 and saves
- **THEN** "Taxi" has the icon 🚕 and its name, type and expenses are unchanged

#### Scenario: Remove an icon
- **GIVEN** "Coffee" has the icon ☕
- **WHEN** the user picks "No icon" and saves
- **THEN** "Coffee" has no icon and its tile shows "C"

#### Scenario: Cancel keeps the icon
- **GIVEN** "Coffee" has the icon ☕
- **WHEN** the user picks 🍰 and cancels
- **THEN** "Coffee" still has the icon ☕

#### Scenario: Pick an emoji outside the quick grid
- **WHEN** the user adds "Суші", opens "All emoji", searches "суші", picks 🍣 and saves
- **THEN** "Суші" is stored with the icon 🍣 and its tile shows 🍣

#### Scenario: Search finds nothing
- **WHEN** the user searches "xyzxyz" in "All emoji"
- **THEN** the picker says nothing was found, and the selected icon is unchanged

#### Scenario: Picker works offline
- **GIVEN** the app was opened online at least once since install, and the device is now offline
- **WHEN** the user opens "All emoji"
- **THEN** every emoji and the search are available

#### Scenario: Icons saved by the previous version
- **GIVEN** categories saved by the previous version with icons from the old set of 48, and some with no icon
- **WHEN** the new version opens them
- **THEN** each keeps its icon or its first-letter badge, unchanged

#### Scenario: Stored value is not an emoji
- **GIVEN** a category whose stored icon is "abc"
- **WHEN** it is shown on the entry screen or in Settings
- **THEN** it shows its first letter, and the stored row is not rewritten

## ADDED Requirements

### Requirement: Suggesting an icon from the category name
The app SHALL suggest at most one emoji for a category name. It SHALL try these sources in order and stop at the first that matches: the user's other categories that have an icon; a built-in list of spending words; emoji names and keywords in Ukrainian, Russian and English; then the same with one typo allowed for words of 5 or more letters. Matching SHALL ignore letter case and apostrophe variants and SHALL match word beginnings. A name with no match SHALL have no suggestion.

#### Scenario: Own category wins
- **GIVEN** a category "Кава" with the icon 🍰
- **WHEN** the name is "Кава вдома"
- **THEN** the suggested icon is 🍰

#### Scenario: Spending word list
- **WHEN** the name is "АТБ" or "Комуналка" or "Bolt"
- **THEN** the suggested icon is 🛒, 💡 or 🚕 respectively

#### Scenario: Emoji keyword in Ukrainian
- **WHEN** the name is "Ліки"
- **THEN** the suggested icon is 💊

#### Scenario: Emoji keyword in English or Russian, any case
- **WHEN** the name is "COFFEE" or "Кофе"
- **THEN** the suggested icon is ☕

#### Scenario: Word beginning and apostrophes
- **WHEN** the name is "Кав'ярня", "Кав’ярня" or "Кавʼярня"
- **THEN** the suggested icon is ☕

#### Scenario: First matching word wins
- **WHEN** the name is "Таксі на каву"
- **THEN** the suggested icon is 🚕

#### Scenario: One typo in a long word
- **WHEN** the name is "Аптекп"
- **THEN** the suggested icon is 💊

#### Scenario: No typo matching for short words
- **WHEN** the name is "Кафа"
- **THEN** the typo rule does not turn it into ☕

#### Scenario: No match
- **WHEN** the name is "Xyz" or is empty or only spaces
- **THEN** there is no suggested icon

#### Scenario: Deleted categories are ignored
- **GIVEN** a deleted category "Кава" with the icon 🍰
- **WHEN** the name is "Кава"
- **THEN** the suggested icon is ☕

#### Scenario: Works offline
- **GIVEN** the app was opened online at least once since install, and the device is now offline
- **WHEN** the name is "Ліки"
- **THEN** the suggested icon is 💊

#### Scenario: Emoji data not loaded yet
- **GIVEN** the emoji keyword data could not be loaded
- **WHEN** the name is "Комуналка"
- **THEN** the suggested icon is 💡, from the built-in list, and the sheet keeps working

### Requirement: Suggested icon when adding a category
When the user adds a category, the sheet SHALL select the suggested icon as the name changes, until the user picks an icon or "No icon" themselves. After that the user's choice SHALL stay, whatever the name becomes. Saving SHALL store the selected icon, exactly as if the user had picked it.

#### Scenario: Icon follows the name
- **WHEN** the user opens a new category sheet and types "Таксі"
- **THEN** 🚕 is selected

#### Scenario: Icon updates while typing
- **GIVEN** the user typed "Кава" and ☕ is selected
- **WHEN** the user changes the name to "Таксі"
- **THEN** 🚕 is selected

#### Scenario: No match clears the suggestion
- **GIVEN** the user typed "Кава" and ☕ is selected
- **WHEN** the user changes the name to "Xyz"
- **THEN** "No icon" is selected

#### Scenario: User's pick wins
- **GIVEN** the user typed "Кава" and ☕ was suggested
- **WHEN** the user picks 🍰 and then changes the name to "Таксі"
- **THEN** 🍰 stays selected

#### Scenario: User chose no icon
- **GIVEN** the user typed "Кава" and ☕ was suggested
- **WHEN** the user picks "No icon" and saves
- **THEN** the category is stored with no icon

#### Scenario: Saving a suggested icon
- **WHEN** the user types "Ліки" and saves without touching the picker
- **THEN** "Ліки" is stored with the icon 💊

### Requirement: Suggested icon when editing a category
When the user edits a category that has no icon and its name has a suggestion, the sheet SHALL show that icon with a "Use" control, and tapping it SHALL select the icon. When editing, the sheet SHALL NOT change the selected icon by itself. A category that already has an icon SHALL get no suggestion.

#### Scenario: Old category without an icon
- **GIVEN** "Таксі" was saved by an earlier version and has no icon
- **WHEN** the user opens it in Settings
- **THEN** the sheet shows 🚕 as a suggestion, and "No icon" is still selected

#### Scenario: Using the suggestion
- **GIVEN** the sheet for "Таксі" shows 🚕 as a suggestion
- **WHEN** the user taps "Use" and saves
- **THEN** "Таксі" has the icon 🚕, and its name, type and expenses are unchanged

#### Scenario: Ignoring the suggestion
- **GIVEN** the sheet for "Таксі" shows 🚕 as a suggestion
- **WHEN** the user saves without tapping "Use"
- **THEN** "Таксі" still has no icon

#### Scenario: Category already has an icon
- **GIVEN** "Кава" has the icon 🍰
- **WHEN** the user opens it in Settings
- **THEN** no suggestion is shown and 🍰 stays selected

#### Scenario: A category does not suggest from itself
- **GIVEN** "Кава" has no icon
- **WHEN** the user opens it in Settings
- **THEN** the suggestion comes from the other sources (☕), not from "Кава" itself

#### Scenario: Renaming suggests for the new name
- **GIVEN** "Xyz" has no icon and no suggestion is shown
- **WHEN** the user renames it to "Аптека"
- **THEN** the sheet shows 💊 as a suggestion
