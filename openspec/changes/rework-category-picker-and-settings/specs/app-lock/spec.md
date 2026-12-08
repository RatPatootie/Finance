# Spec Delta

## MODIFIED Requirements

### Requirement: Turning the lock on
The Security page of Settings SHALL have an "App lock" row, off by default. Turning it on SHALL require a PIN of 4 to 6 digits, typed twice on the keypad. Setup SHALL warn that a forgotten PIN without Face ID cannot be reset.

#### Scenario: Set a PIN
- **GIVEN** the lock is off
- **WHEN** the user turns it on and types 2580 twice
- **THEN** the lock is on and the app stays unlocked for 7 days

#### Scenario: PINs do not match
- **WHEN** the user types 2580 and then 2581
- **THEN** a message says the PINs differ and the lock stays off

#### Scenario: Existing users after the update
- **GIVEN** a user who has not turned the lock on
- **WHEN** the new version opens
- **THEN** no lock screen is shown
