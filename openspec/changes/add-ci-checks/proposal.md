# Proposal

## Why

Nothing checks a pull request before it is merged: tests, the production build and OpenSpec validation are run by hand, if at all. The app has real users, so a broken build or a failing data-migration test must stop a merge automatically.

## What Changes

- A GitHub Actions workflow `ci.yml` runs on every pull request to `master` and on every push to `master`. It has these jobs:
  - **frontend:** `npm ci`, `ng test` (headless, run once), and `ng build`. It runs only when `frontend/**` changes.
  - **openspec:** `openspec validate --all --strict`. It runs only when `openspec/**` changes.
  - **backend:** `dotnet build` and `dotnet test`. It runs only when `backend/**` changes, and is skipped until a test project exists.
- A required status check on `master` so a red check blocks merging. The repository owner sets this in GitHub branch protection settings; it is not done by this change.
- npm and NuGet caching to keep runs fast and within the free Actions minutes.

No app behaviour changes, so this change has no specs (`skip_specs: true`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- Tooling only: `.github/workflows/ci.yml`, and possibly a `test:ci` script in `frontend/package.json`.
- Frontend and backend code: not touched. Stored user data: not touched.
- Cost: GitHub Actions is free for public repositories, and private ones get 2,000 minutes a month. A run should take about 3–5 minutes.
