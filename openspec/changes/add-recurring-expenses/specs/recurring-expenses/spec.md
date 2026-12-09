# Spec Delta

## Purpose

Lets the user define payments that repeat every month and have the app add them as expenses on their day, so the balance and budget stay right without typing them each time.

## ADDED Requirements

### Requirement: Managing recurring payments
The Budget page SHALL have a "Recurring payments" row, showing how many there are, that opens a list of recurring payments with controls to add, edit, pause and remove them. A payment SHALL have a name (1–24 characters), an amount of at least 0,01 ₴, an active Normal category, a day of the month from 1 to 31, a start month, and optionally an end month. The list SHALL show each payment's next date and the total per month of the active ones.

#### Scenario: Add rent
- **WHEN** the user adds "Rent", 8 000,00 ₴, category "Rent", day 5, starting December 2026
- **THEN** the list shows "Rent · 8 000,00 ₴ · next 5 Dec" and a monthly total of 8 000,00 ₴

#### Scenario: Frozen categories are not offered
- **WHEN** the user picks a category for a payment
- **THEN** only active Normal categories are offered

#### Scenario: Invalid amount
- **WHEN** the user enters 0 as the amount
- **THEN** saving is disabled

#### Scenario: Paused payment
- **GIVEN** "Netflix" is paused
- **WHEN** the list is shown
- **THEN** "Netflix" is marked paused, shows no next date, and is left out of the monthly total

### Requirement: Adding due payments
When the app opens or returns to the foreground, it SHALL add an expense for every occurrence of every active payment from its start through today (Kyiv time) that has not been added before, dated on the occurrence day, in the payment's category and amount. A day past the end of a short month SHALL fall on that month's last day. Occurrences after today, after the end month or while paused SHALL NOT be added. When expenses were added, a message SHALL say how many.

#### Scenario: Due today
- **GIVEN** "Rent" is due on day 5, and today is 2026-12-05
- **WHEN** the app opens
- **THEN** an expense of 8 000,00 ₴ in "Rent" dated 2026-12-05 is added, and the message reads "Added 1 recurring payment"

#### Scenario: Not yet due
- **GIVEN** "Rent" is due on day 5, and today is 2026-12-04
- **WHEN** the app opens
- **THEN** nothing is added

#### Scenario: Missed while closed
- **GIVEN** "Phone" is due on day 10 from October, and the app was last opened on 2026-09-30
- **WHEN** the app opens on 2026-12-12
- **THEN** expenses dated 2026-10-10, 2026-11-10 and 2026-12-10 are added

#### Scenario: Day 31 in February
- **GIVEN** a payment due on day 31
- **WHEN** the app opens on 2027-02-28
- **THEN** an expense dated 2027-02-28 is added

#### Scenario: Leap year
- **GIVEN** a payment due on day 30
- **WHEN** the app opens on 2028-02-29
- **THEN** an expense dated 2028-02-29 is added

#### Scenario: Opened twice
- **GIVEN** today's occurrence was added this morning
- **WHEN** the app opens again the same day
- **THEN** nothing more is added

#### Scenario: End month
- **GIVEN** a payment ending in November 2026
- **WHEN** the app opens on 2026-12-20
- **THEN** no December occurrence is added

#### Scenario: Paused then resumed
- **GIVEN** "Gym" was paused for October and November and resumed on 2026-12-01
- **WHEN** the app opens on 2026-12-15 with "Gym" due on day 3
- **THEN** only the December occurrence is added

### Requirement: Added expenses behave like any expense
An expense added from a payment SHALL be an ordinary expense: it SHALL reduce the balance, count in the daily budget according to its category, show in lists and statistics, and be editable and deletable. An occurrence the user deleted or edited SHALL never be added again or changed by the payment.

#### Scenario: Rent left out of the daily budget
- **GIVEN** "Rent" does not count in the daily budget
- **WHEN** the rent occurrence is added today
- **THEN** the balance drops by 8 000,00 ₴ and left for today does not change

#### Scenario: Deleted occurrence stays deleted
- **GIVEN** the user deleted the December "Rent" expense
- **WHEN** the app opens again in December
- **THEN** it is not added again

#### Scenario: Edited occurrence stays edited
- **GIVEN** the user changed December's "Phone" expense from 300,00 ₴ to 350,00 ₴
- **WHEN** the app opens again
- **THEN** it stays 350,00 ₴

### Requirement: Changing or removing a payment
Editing a payment SHALL affect only occurrences that have not been added yet. Removing a payment SHALL keep every expense already added. When a category is removed and its expenses move to another category, its payments SHALL move with them.

#### Scenario: Price rise
- **GIVEN** "Netflix" was added in November at 250,00 ₴
- **WHEN** the user changes the amount to 300,00 ₴ on 2026-11-20
- **THEN** November stays 250,00 ₴, and December is added as 300,00 ₴

#### Scenario: Remove a payment
- **GIVEN** "Gym" has added 3 expenses
- **WHEN** the user removes "Gym"
- **THEN** the 3 expenses stay, and no more are added

#### Scenario: Category removed
- **GIVEN** "Phone" uses the category "Bills"
- **WHEN** the user removes "Bills" and its expenses move to "Other"
- **THEN** "Phone" now uses "Other"

### Requirement: Recurring payments are stored offline
Payments SHALL be stored on the device and survive restarts and upgrades, with an id, updated-at and a deleted flag like other records, so they can be synced later.

#### Scenario: Survives restart
- **GIVEN** the user added "Rent"
- **WHEN** the app is closed and reopened
- **THEN** "Rent" is still in the list
