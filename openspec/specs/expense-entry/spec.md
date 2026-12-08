# expense-entry Specification

## Purpose

Lets the user record, review, correct and remove expenses on their iPhone in 2–3 taps, fully offline, with amounts stored as exact kopecks and days counted in Europe/Kyiv time.

## Requirements

### Requirement: Amount entry with keypad
The entry screen SHALL provide an on-screen keypad with digits 0–9, a decimal separator and backspace. The amount is in UAH with at most two decimal places. It SHALL be stored as an integer number of kopecks.

#### Scenario: Whole hryvnias
- **WHEN** the user types 1, 2, 5
- **THEN** the amount shows "125" and equals 12500 kopecks

#### Scenario: Hryvnias and kopecks
- **WHEN** the user types 4, 9, separator, 9, 9
- **THEN** the amount shows "49.99" and equals 4999 kopecks

#### Scenario: No third decimal digit
- **GIVEN** the amount shows "10.50"
- **WHEN** the user types 7
- **THEN** the amount still shows "10.50"

#### Scenario: Only one separator
- **GIVEN** the amount shows "3.5"
- **WHEN** the user taps the separator again
- **THEN** the amount still shows "3.5"

#### Scenario: Leading zero is replaced
- **GIVEN** the amount is empty
- **WHEN** the user types 0, then 7
- **THEN** the amount shows "7"

#### Scenario: Separator first
- **GIVEN** the amount is empty
- **WHEN** the user taps the separator, then 5
- **THEN** the amount shows "0.5" and equals 50 kopecks

#### Scenario: Backspace
- **GIVEN** the amount shows "12.3"
- **WHEN** the user taps backspace twice
- **THEN** the amount shows "12"

#### Scenario: Upper bound
- **GIVEN** the amount shows "9999999"
- **WHEN** the user types another digit
- **THEN** the amount still shows "9999999" (the maximum is 9 999 999.99 UAH)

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

### Requirement: Date defaults to today in Europe/Kyiv
Each expense SHALL have a calendar date. The date SHALL default to today's date in Europe/Kyiv, whatever the device time zone.

#### Scenario: Late evening in Kyiv
- **GIVEN** the time is 2026-11-30 23:30 in Kyiv (21:30 UTC)
- **WHEN** an expense is saved with the default date
- **THEN** its date is 2026-11-30

#### Scenario: Just after midnight in Kyiv
- **GIVEN** the time is 2026-12-01 00:10 in Kyiv (2026-11-30 22:10 UTC)
- **WHEN** an expense is saved with the default date
- **THEN** its date is 2026-12-01

#### Scenario: Last day of the month
- **GIVEN** today in Kyiv is 2026-02-28
- **WHEN** an expense is saved with the default date
- **THEN** its date is 2026-02-28, and from 00:00 Kyiv time the default becomes 2026-03-01

#### Scenario: Daylight saving change
- **GIVEN** the time is 2026-03-29 03:30 Kyiv summer time, just after the clocks go forward
- **WHEN** an expense is saved with the default date
- **THEN** its date is 2026-03-29

#### Scenario: Device set to another time zone
- **GIVEN** the device time zone is America/New_York, where it is 2026-11-30 19:00, which is 2026-12-01 02:00 in Kyiv
- **WHEN** an expense is saved with the default date
- **THEN** its date is 2026-12-01

#### Scenario: Default refreshes after midnight
- **GIVEN** the app was left open on the entry screen before midnight Kyiv time
- **WHEN** an expense is saved after midnight without changing the date
- **THEN** it gets the new day's date

### Requirement: Choosing another date before saving
The entry screen SHALL let the user pick a date other than today before tapping a category. Future dates SHALL NOT be selectable. The next time the entry screen opens, the date SHALL be today again.

#### Scenario: Log yesterday's purchase
- **GIVEN** today is 2026-11-23 and the user picks 2026-11-22
- **WHEN** the user enters "60" and taps "Fun"
- **THEN** an expense of 6000 kopecks in "Fun" dated 2026-11-22 is stored
- **AND** the next time the entry screen opens, the date is today

#### Scenario: Future date not allowed
- **GIVEN** today is 2026-11-23
- **WHEN** the user opens the date picker
- **THEN** 2026-11-24 and later cannot be chosen

#### Scenario: Non-default date is visible
- **GIVEN** the user picked a date other than today
- **WHEN** the entry screen is shown
- **THEN** the chosen date is clearly shown, so it isn't saved by mistake

### Requirement: Today's expenses and total
The home screen SHALL list today's (Europe/Kyiv) expenses that are not deleted, newest first, each with amount, category and time added, and SHALL show their sum in UAH as its main figure.

#### Scenario: List and total
- **GIVEN** today has expenses of 8500 and 4000 kopecks and none are deleted
- **WHEN** the home screen is shown
- **THEN** both are listed, newest first, and the total shows 125.00 ₴

#### Scenario: Past-dated expense is not in today's list
- **GIVEN** the user saves an expense dated yesterday
- **WHEN** the home screen is shown
- **THEN** that expense is not in today's list and not in today's total

#### Scenario: Empty day
- **GIVEN** today has no expenses
- **WHEN** the home screen is shown
- **THEN** an empty-state message is shown and the total is 0.00 ₴

#### Scenario: Day rolls over
- **GIVEN** the list shows yesterday's items and the app stays open past midnight Kyiv time
- **WHEN** the screen is shown again or comes back to the foreground
- **THEN** the list and total are for the new day

### Requirement: Delete with undo
The user SHALL be able to delete an expense from today's list. Deletion SHALL be a soft delete, so the record is kept and marked deleted with a new updated-at. An Undo action SHALL be offered for at least 5 seconds and fully restore the expense.

#### Scenario: Delete and undo
- **GIVEN** today's list contains an expense of 4000 kopecks
- **WHEN** the user deletes it and taps Undo
- **THEN** the expense is back in the list and the total includes it again

#### Scenario: Delete without undo
- **WHEN** the user deletes an expense and does not tap Undo
- **THEN** the expense leaves the list and the total, and the stored record is marked deleted, not removed

### Requirement: Edit an expense
Tapping an expense in today's list SHALL open an editor for its amount, category and date, with the same amount rules, the same no-future-date rule and the same active-category list as entry. Saving SHALL update the record and its updated-at. Cancelling SHALL change nothing.

#### Scenario: Change amount
- **GIVEN** an expense of 8500 kopecks in "Food"
- **WHEN** the user edits the amount to "58" and saves
- **THEN** the expense is 5800 kopecks and today's total updates

#### Scenario: Move to another day
- **GIVEN** an expense dated today
- **WHEN** the user changes its date to yesterday and saves
- **THEN** it leaves today's list and today's total

#### Scenario: Zero amount rejected in editor
- **WHEN** the user clears the amount in the editor
- **THEN** saving is disabled

#### Scenario: Cancel
- **WHEN** the user changes fields and cancels
- **THEN** the stored expense is unchanged

### Requirement: Expense record
Each expense SHALL have a client-generated unique id, amount in kopecks, category id, date (YYYY-MM-DD, Kyiv), created-at and updated-at timestamps, and a deleted flag.

#### Scenario: New expense has sync fields
- **WHEN** an expense is saved
- **THEN** it has a unique id, deleted = false, and created-at equal to updated-at

#### Scenario: Edit bumps updated-at only
- **WHEN** an expense is edited
- **THEN** updated-at is later than before and id and created-at are unchanged

### Requirement: Offline and persistent
Saving, listing, editing and deleting SHALL work with no network connection. Data SHALL survive closing the app and restarting the phone.

#### Scenario: Airplane mode
- **GIVEN** the phone is offline
- **WHEN** the user saves an expense
- **THEN** it is stored and listed with no error

#### Scenario: Survives restart
- **GIVEN** an expense was saved
- **WHEN** the app is closed and opened again
- **THEN** the expense is still in today's list

#### Scenario: Storage failure is reported
- **GIVEN** saving to device storage fails
- **WHEN** the user taps a category
- **THEN** an error message is shown and the typed amount is kept so the user can try again

### Requirement: Today's budget bar
When a daily limit is set, the home screen SHALL show under the "left today" line a thin bar of how much of today's available amount is used, with no visible text; screen readers SHALL hear the spent amount and the available amount. The bar SHALL fill in proportion to today's budget spending, capped at full, in the status colour (so it is full and red once the available amount is exceeded or when it is 0 or less). Without a daily limit there SHALL be no bar.

#### Scenario: Part of the limit used
- **GIVEN** today's available amount is 400,00 ₴ and 150,00 ₴ was spent today
- **WHEN** the home screen is shown
- **THEN** the bar is 37,5 % full and green, with no text beside it

#### Scenario: Over the limit
- **GIVEN** today's available amount is 400,00 ₴ and 520,00 ₴ was spent today
- **WHEN** the home screen is shown
- **THEN** the bar is full and red

#### Scenario: No daily share
- **GIVEN** no daily share is set
- **WHEN** the home screen is shown
- **THEN** no bar is shown

#### Scenario: Carried-over money widens the bar's range
- **GIVEN** the daily limit is 400,00 ₴ and 200,00 ₴ was carried over from yesterday
- **WHEN** 300,00 ₴ is spent today
- **THEN** the bar is 50 % full

### Requirement: Swipe a row to delete
Swiping a row in the day list from right to left past a third of its width SHALL delete it in the same way as the trash button, with Undo. While swiping, the row SHALL follow the finger and show a red delete area behind it. Below the threshold it SHALL slide back and nothing SHALL be deleted. A mostly vertical gesture SHALL scroll the list instead.

#### Scenario: Swipe far enough
- **GIVEN** the day list shows an expense of 40,00 ₴
- **WHEN** the user swipes it from right to left past a third of its width
- **THEN** it is deleted and an Undo action is offered

#### Scenario: Short swipe
- **WHEN** the user swipes a row left by less than a third of its width and lets go
- **THEN** the row slides back and nothing is deleted

#### Scenario: Left to right does nothing
- **WHEN** the user swipes a row from left to right
- **THEN** the row slides back and nothing is deleted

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
