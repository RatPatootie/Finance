# Spec Delta

## Purpose

Keeps the user's data on the server and on all their devices in step, automatically and in the background, without ever making the app depend on the network.

## ADDED Requirements

### Requirement: Signing in to sync
The Data page SHALL offer "Sign in to sync" while signed out. Signing in SHALL use the server's sign-in and return to the app, which SHALL then start syncing. "Sign out" SHALL stop syncing, forget the sign-in and keep all data on the device.

#### Scenario: Sign in
- **GIVEN** the user is signed out
- **WHEN** the user taps "Sign in to sync" and completes the sign-in
- **THEN** the app returns to the Data page, shows the account name and starts syncing

#### Scenario: Sign-in cancelled
- **WHEN** the user starts signing in and goes back without finishing
- **THEN** the app is signed out as before and no error is shown

#### Scenario: Sign out keeps data
- **GIVEN** the user is signed in with 200 expenses on the phone
- **WHEN** the user signs out
- **THEN** all 200 expenses remain, and nothing is sent to the server any more

#### Scenario: Sign-in expired
- **GIVEN** the sign-in has expired and cannot be refreshed
- **WHEN** a sync runs
- **THEN** status reads "Sign-in expired", local changes stay queued, and nothing is lost

### Requirement: Local changes are queued and pushed
While signed in, every change to an expense, category or the budget settings SHALL be queued on the device in the same step as the change, and pushed to the server by the next sync. A queued change SHALL leave the queue only after the server has accepted or ignored it. Changes made while signed out SHALL be pushed after the next sign-in.

#### Scenario: Offline entry
- **GIVEN** the phone is offline
- **WHEN** the user saves 3 expenses
- **THEN** they are saved and shown as usual, and status reads "Offline · 3 changes waiting"

#### Scenario: Back online
- **GIVEN** 3 changes are waiting
- **WHEN** the network returns
- **THEN** they are pushed, and status reads "Synced just now"

#### Scenario: App closed before pushing
- **GIVEN** a change is queued
- **WHEN** the app is closed and opened later
- **THEN** the change is still queued and is pushed on the next sync

#### Scenario: Push fails halfway
- **GIVEN** a push of 800 changes where the second batch fails
- **WHEN** the sync stops
- **THEN** the first batch has left the queue, the rest is still queued, and the next sync continues from there

### Requirement: Server changes are merged by last write wins
Sync SHALL pull every server change after the device's cursor and apply each record only if the device has no record with that id, or the server's copy has a later updated-at. Applying pulled records SHALL NOT queue them to be pushed back.

#### Scenario: Expense from another phone
- **GIVEN** phone B saved an expense and synced
- **WHEN** phone A syncs
- **THEN** the expense appears on phone A, and the balance and today's budget update

#### Scenario: Newer local edit wins
- **GIVEN** phone A edited expense X at 10:05 and has not synced, and the server has X from 10:00
- **WHEN** phone A syncs
- **THEN** X keeps phone A's version on the phone and on the server

#### Scenario: Deletion from another phone
- **GIVEN** phone B deleted expense X after phone A last synced
- **WHEN** phone A syncs
- **THEN** X disappears from phone A's lists and totals

#### Scenario: No echo
- **WHEN** phone A pulls 50 records from the server
- **THEN** nothing new is queued to be pushed

### Requirement: First sync merges same-name categories
On the first sync of a device, when a pulled active category has the same name (ignoring case) as a different active local category, the device SHALL move its local expenses to the pulled category and remove the local duplicate, so that each name exists once. Every moved expense and the removed category SHALL get a new updated-at, so the merge syncs.

#### Scenario: Second phone with default categories
- **GIVEN** phone A has synced "Food" with 100 expenses, and a new phone B has its own default "Food" with 2 expenses
- **WHEN** phone B syncs for the first time
- **THEN** phone B has one "Food" holding all 102 expenses, and after phone A syncs, phone A also has one "Food" with 102

#### Scenario: Different names are kept
- **GIVEN** phone B has a local category "Kids" that the server does not have
- **WHEN** phone B syncs for the first time
- **THEN** "Kids" is uploaded and kept

### Requirement: Sync never blocks the app
Sync SHALL run in the background on app start, on return to the foreground, when the network returns, a few seconds after a local change, and on "Sync now". The app SHALL stay fully usable while syncing, offline, or while the server is unavailable. Failures SHALL be retried with increasing delays and shown only as status.

#### Scenario: Server waking up
- **GIVEN** the server takes 60 seconds to answer
- **WHEN** the user opens the app and adds an expense
- **THEN** the expense is saved instantly, and status reads "Server is waking up…" until the sync completes

#### Scenario: Server down
- **GIVEN** the server returns errors
- **WHEN** syncs run
- **THEN** the app works normally, changes stay queued, and retries happen less and less often, up to every 15 minutes

#### Scenario: Sync now
- **WHEN** the user taps "Sync now"
- **THEN** a sync starts at once, even during a retry delay

### Requirement: Sync status
The Data page SHALL show the sync state: signed out, syncing, synced with the time of the last success, offline with the number of waiting changes, server waking up, or sign-in expired. The Data section summary in Settings SHALL be unchanged by sync.

#### Scenario: Last success
- **GIVEN** the last successful sync was 2 minutes ago
- **WHEN** the Data page is shown
- **THEN** it reads "Synced 2 min ago"

#### Scenario: Signed out
- **WHEN** the user has never signed in
- **THEN** the Data page reads "Sync is off" with "Sign in to sync"

### Requirement: Sync is off by default
A new or upgraded installation SHALL NOT sync and SHALL NOT contact the sync server until the user turns sync on by signing in. While sync is off, every feature of the app SHALL work on the device alone.

#### Scenario: Fresh install
- **WHEN** the user installs the app and adds expenses without signing in
- **THEN** no request is made to the sync server and the Data page reads "Sync is off"

#### Scenario: Upgrade from a version without sync
- **GIVEN** a user with 500 expenses on a version without sync
- **WHEN** the app updates to this version
- **THEN** sync is off, nothing is uploaded, and all 500 expenses are shown as before

#### Scenario: Turning sync off again
- **GIVEN** sync is on
- **WHEN** the user signs out on the Data page
- **THEN** sync is off, no further requests are made to the sync server, and the device keeps working alone

### Requirement: App lock and sync are independent
The app lock (PIN, Face ID or Touch ID) SHALL guard opening the app whether sync is on or off, and the sync sign-in SHALL NOT unlock the app or replace the lock. Turning the lock on or off, or changing the PIN, SHALL NOT change the sync sign-in, and signing in or out of sync SHALL NOT change the lock. Lock data SHALL never be sent to the sync server.

#### Scenario: Returning from sign-in while locked
- **GIVEN** the app lock is on
- **WHEN** the user completes the Google or Microsoft sign-in and returns to the app
- **THEN** the app asks for Face ID or the PIN before showing any data, and sync starts only after it is unlocked

#### Scenario: Lock changes keep sync
- **GIVEN** sync is on
- **WHEN** the user turns the lock off, or changes the PIN
- **THEN** sync stays on with the same account

#### Scenario: Sign out keeps the lock
- **GIVEN** the lock is on and sync is on
- **WHEN** the user signs out of sync
- **THEN** the lock is still on with the same PIN and Face ID

#### Scenario: No lock data on the server
- **GIVEN** the lock is on and sync is on
- **WHEN** a sync runs
- **THEN** no PIN, PIN hash or passkey data is sent

### Requirement: Sign-in returns to the installed app
When the app runs from the Home Screen, the sync sign-in SHALL hand its result back to that installed app, not to a separate Safari tab, so that the installed app ends up signed in. If the result cannot be handed back, the app SHALL stay signed out and say so, without losing data.

#### Scenario: Sign in from the Home Screen app on iPhone
- **GIVEN** the app runs from the iPhone Home Screen and sync is off
- **WHEN** the user taps "Sign in to sync" and completes the Google sign-in
- **THEN** the Home Screen app shows the account name and starts syncing

#### Scenario: Sign-in window closed
- **WHEN** the user closes the sign-in window before finishing
- **THEN** the app stays signed out and no error is shown

#### Scenario: Result cannot be handed back
- **GIVEN** the sign-in finished but its result did not reach the installed app within 2 minutes
- **WHEN** the app checks
- **THEN** the app stays signed out and says "Sign-in didn't complete. Try again."
