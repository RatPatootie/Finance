# Spec Delta

## Purpose

Keeps the user's on-device data from being cleared by the browser, and shows the user whether it is protected and how much is stored.

## ADDED Requirements

### Requirement: Asking for persistent storage
On every launch the app SHALL check whether its storage is persistent. If it is not, and the browser supports the request, the app SHALL ask for persistent storage once in that launch. A refusal or an unsupported browser SHALL NOT show an error or block the app.

#### Scenario: Not yet persistent
- **GIVEN** the browser reports the storage is not persistent
- **WHEN** the app launches
- **THEN** the app asks for persistent storage once

#### Scenario: Already persistent
- **GIVEN** the browser reports the storage is persistent
- **WHEN** the app launches
- **THEN** the app does not ask again

#### Scenario: Browser refuses
- **GIVEN** the browser refuses persistent storage
- **WHEN** the app launches
- **THEN** the home screen works as usual and no error is shown

#### Scenario: Storage API missing
- **GIVEN** the browser has no storage manager API
- **WHEN** the app launches
- **THEN** nothing is asked and the app works as usual

### Requirement: Data page
The Data page SHALL show: whether the storage is protected, whether the app is running from the Home Screen, the storage used, and how many non-deleted expenses and categories are stored. Storage SHALL count as protected when the browser reports it persistent or when the app runs from the Home Screen.

#### Scenario: Protected from the Home Screen
- **GIVEN** the app runs from the Home Screen and the browser reports the storage is not persistent
- **WHEN** the user opens the Data page
- **THEN** storage reads "Protected"

#### Scenario: At risk in the browser
- **GIVEN** the app runs in a Safari tab and the storage is not persistent
- **WHEN** the user opens the Data page
- **THEN** storage reads "At risk", with a hint to add the app to the Home Screen and keep a backup

#### Scenario: Counts and usage
- **GIVEN** 250 expenses (3 of them deleted) and 9 categories, and the browser estimates 1 200 000 bytes used
- **WHEN** the user opens the Data page
- **THEN** it shows 247 expenses, 9 categories and "1.2 MB"

#### Scenario: Usage unknown
- **GIVEN** the browser gives no storage estimate
- **WHEN** the user opens the Data page
- **THEN** storage used reads "Unknown" and the rest of the page is shown

#### Scenario: Empty app
- **GIVEN** no expenses yet
- **WHEN** the user opens the Data page
- **THEN** it shows 0 expenses and the default categories' count
