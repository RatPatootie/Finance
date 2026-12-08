# app-lock Specification

## Purpose

Keeps the finance data private on a shared or lost phone with a device lock (PIN, optionally Face ID / Touch ID) that stays unlocked for a week after each unlock.

## Requirements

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

### Requirement: Face ID or Touch ID
When the device supports a platform passkey, the user SHALL be able to add Face ID / Touch ID after setting the PIN. The lock screen SHALL then offer it first. A successful unlock SHALL be verified against the passkey's stored public key.

#### Scenario: Unlock with Face ID
- **GIVEN** the lock is on with Face ID and the app is locked
- **WHEN** the user opens the app and passes Face ID
- **THEN** the app unlocks

#### Scenario: Device without passkeys
- **GIVEN** the browser has no platform passkey support
- **WHEN** the user opens the App lock section
- **THEN** only the PIN is offered

### Requirement: Locked until unlocked
While the lock is on and the device is not within its unlocked period, the app SHALL show only the lock screen, with none of the balance, records or settings visible.

#### Scenario: Opening a locked app
- **GIVEN** the lock is on and the last unlock was 8 days ago
- **WHEN** the app opens
- **THEN** only the lock screen is shown

#### Scenario: Unlock with the PIN
- **GIVEN** the lock screen is shown
- **WHEN** the user types the right PIN
- **THEN** the home screen is shown

### Requirement: Stays unlocked for a week
After a successful unlock the device SHALL stay unlocked for 7 days, across app restarts. When the 7 days run out, the next time the app is opened or brought to the front it SHALL lock. "Lock now" in Settings SHALL lock it at once.

#### Scenario: Within the week
- **GIVEN** the app was unlocked 6 days ago
- **WHEN** the user opens it again
- **THEN** it opens without the lock screen

#### Scenario: After the week
- **GIVEN** the app was unlocked 7 days and 1 minute ago
- **WHEN** the user brings it to the front
- **THEN** the lock screen is shown

#### Scenario: Lock now
- **WHEN** the user taps "Lock now"
- **THEN** the lock screen is shown

### Requirement: Wrong PIN delays
After 5 wrong PINs in a row, PIN entry SHALL be blocked for 30 seconds, doubling after each further wrong PIN up to 15 minutes. The wait SHALL be shown and SHALL survive restarting the app. A right PIN or a Face ID unlock SHALL reset the count.

#### Scenario: Fifth wrong PIN
- **GIVEN** 4 wrong PINs were typed
- **WHEN** a fifth wrong PIN is typed
- **THEN** the PIN keypad is blocked for 30 seconds with a countdown

#### Scenario: Restart does not skip the wait
- **GIVEN** PIN entry is blocked for 60 seconds
- **WHEN** the app is closed and reopened 10 seconds later
- **THEN** PIN entry is still blocked for about 50 seconds

### Requirement: The PIN is not stored
The PIN SHALL be stored only as a PBKDF2-SHA256 hash with a random 16-byte salt and at least 310 000 iterations. The PIN itself SHALL never be written to any storage.

#### Scenario: Stored lock data
- **WHEN** a PIN is set
- **THEN** the stored lock data holds a salt, an iteration count and a hash, and no field equals or contains the PIN

### Requirement: Changing or turning off the lock
Changing the PIN, removing Face ID or turning the lock off SHALL first ask for the current PIN or Face ID. Turning the lock off SHALL remove the stored PIN hash and passkey reference from the device.

#### Scenario: Turn the lock off
- **GIVEN** the lock is on
- **WHEN** the user turns it off and confirms with the PIN
- **THEN** the lock data is removed and no lock screen is shown again
