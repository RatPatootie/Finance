# Proposal

## Why

Data lives on one phone only. To survive a lost phone and to use the app on a second device, each user needs a server copy that devices sync with. The backend project is still the template (`/weatherforecast`). This change builds the server half of sync; the app side is `add-client-sync`.

## What Changes

- **Sync endpoints** in the .NET 10 Minimal API:
  - `POST /api/sync/push` takes a batch of changed expenses, categories and settings, and applies each one by last write wins on `updatedAt`.
  - `GET /api/sync/pull?after=<cursor>` returns everything changed on the server after a cursor, in pages.
  - `GET /api/me` returns the signed-in user, which lets the app check its sign-in.
  - `GET /health` is a liveness check with no database access.
  - `POST /api/auth/handoff` and `/api/auth/handoff/claim` hand a sign-in token to the iPhone Home Screen app that started the sign-in (see `add-client-sync`).
- **Per-user data:**
  - Every row belongs to the signed-in user, taken from App Service Authentication (Easy Auth).
  - A user can never read or write another user's rows.
  - An optional allowlist of user ids can be set in configuration.
- **Storage:**
  - Azure SQL (free offer, serverless, auto-pause), accessed through EF Core with migrations and `EnableRetryOnFailure()`.
  - Money is stored as `decimal(14,2)` hryvnias.
  - Soft delete only; deleted rows stay so that deletions sync.
- **Validation:** the same rules as the app (amount ≥ 0,01 ₴, valid date, name length, known category type). Batches are limited in size.
- **Hosting:**
  - App Service F1, with CORS for the app's Static Web Apps origin, and Easy Auth in token mode so the app can call the API from another origin.
  - A GitHub Actions deploy workflow.
  - Hosting cost stays $0.
- The template `/weatherforecast` endpoint is removed.

## Capabilities

### New Capabilities

- `sync-api`: the server contract for syncing a user's records between devices.

### Modified Capabilities

None. The app is unchanged by this change.

## Impact

- Backend only: `backend/FinanceApp.Api` (endpoints, EF Core model, migrations, auth), a new `backend/FinanceApp.Api.Tests`, and a `.github/workflows/backend-deploy.yml`.
- Frontend: not touched. Stored user data on devices: not touched. A new server database is created empty.
- Azure resources (all free tier):
  - App Service F1 with Authentication (Microsoft account and/or Google), CORS and allowed external redirect URLs;
  - Azure SQL free offer;
  - a $1 budget alert.
- Packages: `Microsoft.EntityFrameworkCore.SqlServer`, `Microsoft.EntityFrameworkCore.Design`, and for tests `Microsoft.AspNetCore.Mvc.Testing` and `Testcontainers.MsSql` (or EF SQLite for fast tests).
