# Spec Delta

## Purpose

Defines how the server stores each user's expenses, categories and budget settings and exchanges changes with their devices, so that data survives a lost phone and stays the same on every device.

## ADDED Requirements

### Requirement: Signed-in user only
Every sync endpoint SHALL require a signed-in user, identified by the App Service authentication principal. A request without a valid sign-in SHALL get 401. When an allowlist of user ids is configured, a user not on it SHALL get 403.

#### Scenario: Not signed in
- **WHEN** a request to `/api/sync/pull` has no sign-in
- **THEN** the response is 401 and no data is returned

#### Scenario: Not on the allowlist
- **GIVEN** the allowlist contains only user A
- **WHEN** user B calls `/api/sync/pull`
- **THEN** the response is 403

#### Scenario: Who am I
- **WHEN** a signed-in user calls `/api/me`
- **THEN** the response contains their user id and display name

### Requirement: Users are isolated
Every stored row SHALL belong to exactly one user. Push SHALL write only the caller's rows, and pull SHALL return only the caller's rows, even if another user has a record with the same id.

#### Scenario: Same id, two users
- **GIVEN** user A has an expense with id X
- **WHEN** user B pushes an expense with id X
- **THEN** B gets their own row X, and A's row X is unchanged

#### Scenario: Pull never leaks
- **GIVEN** users A and B both have data
- **WHEN** A pulls from the start
- **THEN** only A's records are returned

### Requirement: Pushing changes
`POST /api/sync/push` SHALL accept up to 500 records of the kinds expense, category and settings. For each record, the server SHALL store it if it has no row with that id for the user, or if the incoming updated-at is later than the stored one; otherwise it SHALL keep its row. The response SHALL say, per record id, whether it was applied or ignored as older.

#### Scenario: New record
- **WHEN** a device pushes a new expense
- **THEN** it is stored and reported as applied

#### Scenario: Newer wins
- **GIVEN** the server has expense X updated at 10:00
- **WHEN** a device pushes X updated at 10:05 with a new amount
- **THEN** the server stores the new amount and reports applied

#### Scenario: Older is ignored
- **GIVEN** the server has expense X updated at 10:05
- **WHEN** a device pushes X updated at 10:00
- **THEN** the server keeps its row and reports X as ignored

#### Scenario: Equal timestamps
- **GIVEN** the server has expense X updated at 10:05
- **WHEN** a device pushes X updated at 10:05
- **THEN** the server keeps its row and reports X as ignored

#### Scenario: Deletion syncs
- **GIVEN** the server has category C
- **WHEN** a device pushes C with deleted = true and a later updated-at
- **THEN** C is stored as deleted and still returned by pull

#### Scenario: Push is idempotent
- **WHEN** a device pushes the same batch twice
- **THEN** the second response reports every record as ignored and nothing changes

### Requirement: Rejecting invalid records
Push SHALL reject the whole batch with 400 and a list of problems, storing nothing, when any record is invalid: a missing or non-GUID id, an expense amount below 1 kopeck or above 100 000 000,00 ₴, a date not in YYYY-MM-DD form, a category name that is empty or longer than 24 characters, an unknown category type, a timestamp that does not parse, or a batch over 500 records or 1 MB.

#### Scenario: Negative amount
- **WHEN** a batch contains an expense of −5,00 ₴
- **THEN** the response is 400 naming that record, and no record from the batch is stored

#### Scenario: Batch too large
- **WHEN** a device pushes 501 records
- **THEN** the response is 400 and nothing is stored

#### Scenario: Timestamp far in the future
- **WHEN** a record's updated-at is more than 1 day after the server time
- **THEN** the batch is rejected with 400, so a broken clock cannot win every future merge

### Requirement: Pulling changes
`GET /api/sync/pull` SHALL return the caller's records changed on the server after the given cursor, oldest change first, at most 500 per page, with a next cursor and whether more pages remain. Without a cursor it SHALL start from the beginning. The cursor SHALL be assigned by the server, not taken from device clocks.

#### Scenario: First pull
- **GIVEN** the user has 1 200 records on the server
- **WHEN** a new device pulls without a cursor and follows the next cursors
- **THEN** it receives 3 pages (500, 500, 200), the last one saying no more remain

#### Scenario: Only what changed
- **GIVEN** a device pulled up to cursor K
- **WHEN** another device pushes 2 changes and the first device pulls after K
- **THEN** it receives exactly those 2 records

#### Scenario: Nothing new
- **WHEN** a device pulls after the latest cursor
- **THEN** it receives no records and the same cursor

#### Scenario: Ignored push does not change the cursor
- **GIVEN** a push whose records were all ignored as older
- **WHEN** another device pulls after its last cursor
- **THEN** it receives nothing new

### Requirement: Records round-trip unchanged
A record pushed and then pulled SHALL come back with the same id, amount in kopecks, date, category id, kind, name, type, icon, flags, settings values and updated-at. Fields the server does not know SHALL be kept and returned as they were.

#### Scenario: Amount precision
- **WHEN** a device pushes an expense of 12 345 kopecks and pulls it back
- **THEN** the amount is exactly 12 345 kopecks

#### Scenario: Unknown field
- **GIVEN** a newer app adds a field "note" to expenses
- **WHEN** it pushes an expense with a note to a server that does not know the field
- **THEN** pulling returns the note unchanged

### Requirement: Database wake-up
When the database is paused and slow to answer, the API SHALL retry transient failures and SHALL answer within 90 seconds or return 503 with a Retry-After header. `/health` SHALL answer without touching the database.

#### Scenario: Paused database
- **GIVEN** the database has auto-paused
- **WHEN** a device pulls
- **THEN** the request succeeds after the database wakes, or gets 503 with Retry-After, and no data is lost

#### Scenario: Health check
- **WHEN** `/health` is called while the database is paused
- **THEN** it answers 200 without waking the database

### Requirement: Sign-in handoff
The API SHALL let a signed-in sign-in window hand its token to the app that started the sign-in, keyed by a random state the app chose. `POST /api/auth/handoff` SHALL store the caller's token under that state; `POST /api/auth/handoff/claim` SHALL return it once, without a sign-in, to whoever sends the same state. A state SHALL be at least 32 bytes, usable once, and forgotten after 2 minutes.

#### Scenario: Hand off and claim
- **GIVEN** a signed-in sign-in window posted its token under state S
- **WHEN** the app claims S
- **THEN** the app receives the token, and a second claim of S finds nothing

#### Scenario: Expired state
- **GIVEN** a token was posted under state S 3 minutes ago
- **WHEN** the app claims S
- **THEN** nothing is returned

#### Scenario: Not signed in
- **WHEN** a request without a sign-in posts a handoff
- **THEN** the response is 401 and nothing is stored

#### Scenario: Short state
- **WHEN** a handoff uses a state shorter than 32 bytes
- **THEN** the response is 400
