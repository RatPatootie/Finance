# Tasks

## 1. Project setup

- [ ] 1.1 Remove `/weatherforecast`. Add the EF Core SQL Server packages and a `FinanceApp.Api.Tests` xUnit project. Verify that `dotnet build` and `dotnet test` pass with one placeholder test.
- [ ] 1.2 Add `/health` with no database access. Verify with an integration test that it returns 200.

## 2. Auth

- [ ] 2.1 Add the Easy Auth principal `AuthenticationHandler` (production) and the dev handler (Development only). Verify with tests: no headers → 401; headers → a principal with an id and name; the dev handler is not registered in Production.
- [ ] 2.2 Add the allowlist policy and `/api/me`. Verify with tests for "Not signed in", "Not on the allowlist" and "Who am I".

## 3. Data model

- [ ] 3.1 Add the entities, `DbContext`, the `SyncVersion` sequence, indexes, the `Extra` column and the initial migration. Verify that the migration applies to a fresh Testcontainers SQL Server and that the model snapshot matches.
- [ ] 3.2 Add the kopeck ↔ `decimal(14,2)` conversion. Verify with unit tests that 1…1 000 000 and the maximum round-trip exactly.

## 4. Push

- [ ] 4.1 Add the DTOs (kopecks, ISO strings, `[JsonExtensionData]`) and the batch validators. Verify with unit tests for every case of "Rejecting invalid records".
- [ ] 4.2 Add `Merge.Decide`. Verify with unit tests: new, newer, older, equal, and a deletion.
- [ ] 4.3 Add the `POST /api/sync/push` transaction with the app lock and versions. Verify with integration tests for every scenario of "Pushing changes" and "Same id, two users", plus two concurrent pushes for one user ending with the newest row.

## 5. Pull

- [ ] 5.1 Add `GET /api/sync/pull` with the union across tables, ordering by version, page size 500, and an opaque cursor. Verify with integration tests for "First pull", "Only what changed", "Nothing new", "Ignored push does not change the cursor" and "Pull never leaks".
- [ ] 5.2 Round-trip `Extra`. Verify with integration tests for "Amount precision" and "Unknown field".

## 6. Resilience

- [ ] 6.1 Configure `EnableRetryOnFailure` and the command timeout, and map exhausted retries to 503 with `Retry-After`. Verify with a test that a simulated transient failure returns 503 and a header.

## 7. Deploy

- [ ] 7.1 Add `.github/workflows/backend-deploy.yml`: build, test, an `efbundle` migration, and a deploy to App Service through OIDC federated credentials (no publish profile secret). Use the `backend/**` path filter. Verify with a dry run on a branch (all steps up to deploy).
- [ ] 7.2 Document the Azure setup in `backend/README.md`: App Service F1, Authentication with providers, token store, `allowedExternalRedirectUrls`, CORS, the Azure SQL free offer with auto-pause, the $1 budget alert, and the app settings. Verify by following it on a fresh subscription, or by having the owner check it.
- [ ] 7.3 Smoke-test against the deployed API with a token from a real sign-in: `/api/me`, a push, then a pull. Verify by recording the responses in the PR description.

## 8. Sign-in handoff

- [ ] 8.1 Add `POST /api/auth/handoff` and `POST /api/auth/handoff/claim` (hashed state, 2-minute expiry, single use, a rate limit on claim). Verify with integration tests for "Hand off and claim", "Expired state", "Not signed in" and "Short state".
