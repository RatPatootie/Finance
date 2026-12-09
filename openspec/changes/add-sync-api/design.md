# Design

## Context

- `backend/FinanceApp.Api` is the .NET 10 Minimal API template. It has no EF Core, no auth and no tests yet.
- The client records (`frontend/src/app/core/db/models.ts`):
  - `Expense`: `id`, `amountKopecks`, `categoryId`, `date`, `createdAt`, `updatedAt`, `kind?`, `isDeleted`;
  - `Category`: `id`, `name`, `sortOrder`, `type?`, `inDailyBudget?`, `icon?`, `isHidden`, `updatedAt`, `isDeleted`;
  - `BudgetSettings`: one row with id `budget`.
  - Ids are `crypto.randomUUID()`, except the settings id `budget`.
- The app is served from Azure Static Web Apps (SWA) Free, and the API runs on App Service F1, on another origin. Safari blocks third-party cookies, so cookie-based Easy Auth cannot work across the two origins. Moving the app to the API's origin would orphan every user's IndexedDB, which belongs to the SWA origin. So **the app must stay on its origin**.
- Azure SQL free offer: auto-pauses, and waking up takes about 1 minute.

## Goals / Non-Goals

**Goals:** a correct last-write-wins merge; strict per-user isolation; a cursor that does not depend on device clocks; $0 hosting.

**Non-Goals:**
- the client sync engine (`add-client-sync`);
- real-time push (WebSockets, SignalR);
- sharing data between users;
- server-side calculations;
- deleting a user's server data (a possible later "delete my account" change).

## Decisions

### 1. Auth: Easy Auth in token mode
- App Service Authentication with the Microsoft and/or Google providers, using "Allow unauthenticated requests". The API returns 401 itself, which keeps `/health` and CORS preflight open.
- The app signs in by redirecting to `/.auth/login/<provider>?session_mode=token&post_login_redirect_uri=<SWA>/auth/callback`. It receives `#token=…` and sends it as the `X-ZUMO-AUTH` header. The SWA origin goes in `allowedExternalRedirectUrls`.
- App Service CORS allows the SWA origin with the `X-ZUMO-AUTH` and `Content-Type` headers.
- The API reads `X-MS-CLIENT-PRINCIPAL-ID` and `-NAME`. App Service sets these and strips any spoofed copies.
  - A custom `AuthenticationHandler` maps them to a `ClaimsPrincipal`.
  - In Development, a dev handler reads a configured fake user instead.
  - Outside App Service the platform headers cannot be trusted, so the dev handler is never registered in Production.
- An optional `Sync:AllowedUserIds` (an empty list means any signed-in user) is checked by a policy.
- *Alternative: our own JWT issued after login.* Rejected: more code and more secrets, for the same outcome.
- *Alternative: SWA linked backend.* It needs the Standard plan (paid). Rejected.

### 2. Data model: typed tables, plus an `Extra` JSON column

| Table | Key | Columns |
|---|---|---|
| `Expenses` | (`OwnerId`, `Id` guid) | `AmountUah decimal(14,2)`, `CategoryId`, `Date date`, `Kind`, `CreatedAt`, `UpdatedAt datetimeoffset(3)`, `IsDeleted`, `Version bigint`, `Extra nvarchar(max)` |
| `Categories` | (`OwnerId`, `Id`) | `Name nvarchar(24)`, `SortOrder`, `Type`, `InDailyBudget bit null`, `Icon nvarchar(16) null`, `IsHidden`, `UpdatedAt`, `IsDeleted`, `Version`, `Extra` |
| `Settings` | (`OwnerId`, `Id`) | the settings columns, `Version`, `Extra` |

- Unknown incoming JSON properties go into `Extra` and are merged back on output. That keeps older servers lossless for newer apps.
- The API carries money as integer kopecks. The conversion `kopecks / 100m` to and from `decimal(14,2)` happens only at the boundary, and a unit test checks every kopeck value in a sample range round-trips exactly.
- Index: (`OwnerId`, `Version`) on each table.

### 3. Versions and cursor
- A SQL `SEQUENCE SyncVersion` is shared by all tables. Every applied write gets `NEXT VALUE FOR`; ignored writes get nothing.
- Pull returns `Version > after`, `ORDER BY Version` across the three tables (a `UNION ALL` with `TOP 501`), and the cursor is the last version.
- The cursor is opaque to the client: a base64 of the number.

### 4. Merge and concurrency
- Push runs in one transaction and first takes `sp_getapplock(OwnerId)`, so two devices of the same user are serialised.
- Per record: load by key; if it is missing or `incoming.UpdatedAt > stored.UpdatedAt`, upsert with a new version. Otherwise it is ignored.
- The pure `Merge.Decide(stored, incoming)` is unit-tested.

### 5. Validation
- FluentValidation-style hand-written validators, run on the whole batch before anything is written.
- `UpdatedAt` must be no more than server time + 1 day.
- The request body is limited to 1 MB (`MaxRequestBodySize` on the endpoint).

### 6. Resilience
- `UseSqlServer(…, o => o.EnableRetryOnFailure(6, TimeSpan.FromSeconds(30), null))`, with a command timeout of 60 s.
- When the retries are exhausted, a `SqlException` or `RetryLimitExceededException` maps to 503 with `Retry-After: 30`.
- `/health` returns 200 with no database access.

### 7. Migrations and deploy
- EF Core migrations live in the project.
- The deploy workflow builds, runs the tests, publishes, and runs `dotnet ef database update`, through a migration bundle (`efbundle`) using the connection string from GitHub secrets.
- A path filter on `backend/**` triggers it.
- *Alternative: migrate on startup.* Rejected: it hides failures, and an F1 cold start is already slow.

### 8. Tests
- Unit tests cover merge, validation and money conversion.
- Integration tests use `WebApplicationFactory` with the test auth handler and Testcontainers SQL Server. Docker is available on GitHub runners. Locally, these tests are skipped when Docker is missing.

## Risks / Trade-offs

- [F1 has 60 CPU minutes a day and cold starts] → the expected load is tiny, and the client syncs in the background with backoff.
- [Easy Auth tokens expire] → the client calls `/.auth/refresh` with the token and signs in again when that fails (`add-client-sync`).
- [The Azure SQL free offer's monthly vCore limit] → auto-pause stays on, and the free-limit behaviour is set to "auto-pause until next month" rather than to billing.
- [Device clock skew] → last-write-wins uses device timestamps by design. Records more than 1 day in the future are rejected, and the cursor uses server versions.

## Migration Plan

- A new, empty server database, created by the first migration. No device data changes. Rollback: redeploy the previous build; the database stays.
- Later schema changes must be additive; the `Extra` column absorbs new client fields until they get columns.

## Addendum: sign-in handoff

- An iOS Home Screen app may get its sign-in result in another storage context (see `add-client-sync` design 6a). Two small endpoints make the hand-over:
  - `POST /api/auth/handoff {state}` is authenticated and stores the caller's `X-ZUMO-AUTH` token under `SHA-256(state)` in `IMemoryCache`, with a 2-minute absolute expiry;
  - `POST /api/auth/handoff/claim {state}` is anonymous, then reads the entry and removes it.
- Only the hash of `state` is stored. Rate limiting (`AddRateLimiter`, a fixed window of 30 per minute per IP) applies to `claim`.
- An in-memory store is enough: F1 runs a single instance, and a lost entry after a restart only means "try again".
