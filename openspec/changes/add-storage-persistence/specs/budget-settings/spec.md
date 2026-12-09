# Spec Delta

## MODIFIED Requirements

### Requirement: Settings screen
The app SHALL have a Settings screen opened from a settings control on the home screen. It SHALL list the sections Budget, Categories, Frozen money (only when a Frozen category exists), Security and Data, each with a short summary, and SHALL have a control that returns to the home screen. The Budget page SHALL show the current balance, the monthly income, the payday and the daily share.

#### Scenario: Open settings from home
- **GIVEN** the home screen is shown
- **WHEN** the user taps the settings control
- **THEN** the Settings screen lists Budget, Categories, Security and Data, with Budget summarised by the balance

#### Scenario: Back to home
- **GIVEN** the Settings screen is shown
- **WHEN** the user taps back
- **THEN** the home screen is shown

### Requirement: Settings sections open their own pages
Tapping a section on the Settings screen SHALL open that section's page, which SHALL have a back control returning to the Settings screen. Each page SHALL keep the rows, sheets and notes that section had before. Summaries SHALL read: Budget, the balance or "Not set"; Categories, how many there are; Frozen money, the frozen total; Security, "On" or "Off"; Data, "Protected" or "At risk".

#### Scenario: Open the Budget page
- **GIVEN** the Settings screen is shown
- **WHEN** the user taps Budget
- **THEN** the Budget page shows the balance, monthly income, payday and daily share rows

#### Scenario: Back to the Settings screen
- **GIVEN** the Categories page is shown
- **WHEN** the user taps back
- **THEN** the Settings screen is shown

#### Scenario: Summaries
- **GIVEN** the balance is 12 000,00 ₴, there are 9 categories, the lock is off and the storage is persistent
- **WHEN** the Settings screen is shown
- **THEN** Budget reads "12 000,00 ₴", Categories reads "9", Security reads "Off" and Data reads "Protected"

#### Scenario: No Frozen categories
- **GIVEN** no Frozen category exists
- **WHEN** the Settings screen is shown
- **THEN** there is no Frozen money section

#### Scenario: Reloading a section page
- **GIVEN** the Budget page is open
- **WHEN** the app is reloaded
- **THEN** the Budget page is shown again

#### Scenario: Open the Data page
- **GIVEN** the Settings screen is shown
- **WHEN** the user taps Data
- **THEN** the Data page is shown, with a back control to Settings
