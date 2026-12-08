# Spec Delta

## MODIFIED Requirements

### Requirement: Home screen with an add button
The app SHALL open on a home screen with the current balance as the main figure and a smaller "left today" line in its status colour, read as "over today" when negative. Without a balance it SHALL show a set-balance prompt instead, and without a daily share a share prompt instead of that line; both SHALL open the Budget settings page. Below SHALL come an add button that opens the entry screen, the week strip and the chosen day's list (3 newest records, the day total, a control for the rest).

#### Scenario: Open the entry screen
- **GIVEN** the home screen is shown
- **WHEN** the user taps the add button
- **THEN** the entry screen opens with an empty amount and today's date

#### Scenario: Close without saving
- **GIVEN** the entry screen shows the amount "40"
- **WHEN** the user taps close
- **THEN** the home screen is shown and no expense is stored

#### Scenario: Order on the home screen
- **WHEN** the home screen is shown
- **THEN** from top to bottom it shows the balance, the add button, the week strip and the day's list

#### Scenario: Balance and left for today
- **GIVEN** the balance is 11 700,00 ₴, the daily limit is 400,00 ₴ and 150,00 ₴ was spent today
- **WHEN** the home screen is shown
- **THEN** the main figure is "11 700,00 ₴"
- **AND** underneath it reads "250,00 ₴ left today" in green

#### Scenario: Over the limit
- **GIVEN** the daily limit is 400,00 ₴ and 520,00 ₴ was spent today
- **WHEN** the home screen is shown
- **THEN** underneath the balance it reads "120,00 ₴ over today" in red

#### Scenario: No balance yet
- **GIVEN** no balance has been set
- **WHEN** the home screen is shown
- **THEN** it shows a prompt to set the balance instead of the balance
- **AND** tapping the prompt opens the Budget settings page

#### Scenario: No daily share yet
- **GIVEN** the balance is set but the daily share is not
- **WHEN** the home screen is shown
- **THEN** instead of "left today" it shows a prompt to set the daily share, which opens the Budget settings page

#### Scenario: Figures update after a save
- **GIVEN** the home screen shows a balance of 12 000,00 ₴
- **WHEN** the user adds an expense of 85,00 ₴ for today and returns home
- **THEN** the balance shows 11 915,00 ₴ and left for today is 85,00 ₴ lower

#### Scenario: Only the 3 newest expenses are listed
- **GIVEN** 5 expenses were saved today
- **WHEN** the home screen is shown
- **THEN** the 3 newest are listed, the total covers all 5, and a "Show all 5" control is shown

#### Scenario: Show the rest
- **GIVEN** the home screen lists 3 of today's 5 expenses
- **WHEN** the user taps "Show all 5"
- **THEN** all 5 are listed and the control changes to "Show less"

#### Scenario: Three or fewer
- **GIVEN** 3 expenses were saved today
- **WHEN** the home screen is shown
- **THEN** all 3 are listed and no show-all control is shown

### Requirement: Saving with one category tap
The entry screen SHALL show category tiles, an icon above the name, between the amount and the keypad at all times. When the amount is greater than zero, tapping a category, on the screen or in the "More" sheet, SHALL save the expense right away with that amount, category and the selected date, return to the home screen and confirm the save. When the amount is zero or empty, category tiles SHALL look inactive and SHALL NOT save.

#### Scenario: Save in three taps
- **GIVEN** the user tapped the add button and typed "85"
- **WHEN** the user taps "Food"
- **THEN** an expense of 8500 kopecks in "Food" for today is stored
- **AND** the home screen is shown with a short confirmation

#### Scenario: Zero amount cannot be saved
- **GIVEN** the amount is empty or "0" or "0.00"
- **WHEN** the user taps a category
- **THEN** no expense is stored and the entry screen stays open

#### Scenario: Categories are visible before typing
- **GIVEN** the entry screen just opened
- **WHEN** nothing has been typed
- **THEN** the category tiles are visible but inactive, and they become active once the amount is above zero

#### Scenario: Double tap does not create two expenses
- **GIVEN** the amount shows "40"
- **WHEN** the user taps "Transport" twice quickly
- **THEN** exactly one expense of 4000 kopecks is stored

#### Scenario: Save from the More sheet
- **GIVEN** the amount shows "120" and the "More" sheet is open
- **WHEN** the user taps "Books" in the sheet
- **THEN** an expense of 12000 kopecks in "Books" is stored, the sheet closes and the home screen is shown

## ADDED Requirements

### Requirement: Most used categories on the entry screen
The entry screen SHALL show at most 8 tiles in a grid of 4 columns. With 8 or fewer offered categories it SHALL show them all. With more, it SHALL show the 7 used in the most non-deleted expenses dated in the last 60 days, ties and unused ones filled in sort order, then a "More" tile. The shown tiles SHALL keep the picker's order, Normal before Frozen.

#### Scenario: Few categories show all
- **GIVEN** 6 categories are offered
- **WHEN** the entry screen opens
- **THEN** all 6 tiles are shown in sort order and there is no "More" tile

#### Scenario: Exactly eight
- **GIVEN** 8 categories are offered
- **WHEN** the entry screen opens
- **THEN** all 8 tiles are shown and there is no "More" tile

#### Scenario: Many categories show the most used
- **GIVEN** 12 categories are offered and in the last 60 days "Coffee" has 20 expenses, "Food" 15, "Taxi" 9, "Pets" 6, "Gifts" 4, "Health" 2 and "Books" 1, the rest none
- **WHEN** the entry screen opens
- **THEN** those 7 categories are shown in sort order, followed by a "More" tile

#### Scenario: New user with many categories
- **GIVEN** 10 categories are offered and no expenses exist
- **WHEN** the entry screen opens
- **THEN** the first 7 in sort order are shown, followed by a "More" tile

#### Scenario: Old expenses do not count
- **GIVEN** "Ski" has 30 expenses, all dated more than 60 days ago
- **WHEN** the most used categories are worked out
- **THEN** those expenses do not count for "Ski"

#### Scenario: Deleted expenses do not count
- **GIVEN** "Taxi" has 5 expenses in the last 60 days, all deleted
- **WHEN** the most used categories are worked out
- **THEN** "Taxi" counts as unused

### Requirement: All categories sheet
The "More" tile SHALL be active whatever the amount and SHALL open a sheet with every offered category as an icon tile, in the picker's order, and a search field. Typing SHALL keep only categories whose name contains the text, ignoring case and surrounding spaces; with no match the sheet SHALL say "No categories found". Closing the sheet SHALL keep the typed amount. The sheet SHALL NOT offer controls to add, rename or remove categories.

#### Scenario: Open the sheet before typing
- **GIVEN** the entry screen just opened and 12 categories are offered
- **WHEN** the user taps "More"
- **THEN** a sheet lists all 12 categories, inactive because the amount is zero

#### Scenario: Search narrows the list
- **GIVEN** the sheet lists "Food", "Fun" and "Coffee"
- **WHEN** the user types " fo"
- **THEN** only "Food" is listed

#### Scenario: No match
- **WHEN** the user types "zzz" in the sheet's search field
- **THEN** no category is listed and the sheet says "No categories found"

#### Scenario: Close keeps the amount
- **GIVEN** the amount shows "85" and the sheet is open
- **WHEN** the user closes the sheet
- **THEN** the entry screen still shows "85" and nothing is stored
