# Tasks

## 1. Workflow

- [x] 1.1 Add the `test:ci` script (`ng test --watch=false`, headless) to `frontend/package.json`. Verify that it exits 0 locally with all tests passing, and non-zero after a deliberately failing test (reverted afterwards).
- [ ] 1.2 Add `.github/workflows/ci.yml` with a `changes` job (`dorny/paths-filter` or `paths` conditions) and the `frontend`, `openspec` and `backend` jobs, using Node LTS with an npm cache, .NET 10 with a NuGet cache, and `permissions: contents: read`. Verify with `actionlint` locally, or by checking that the workflow parses on a push to a test branch.
- [ ] 1.3 Make the `backend` job run `dotnet test` only when a `*Tests.csproj` exists, and `dotnet build` otherwise. Verify that the run is green on the current scaffold.
- [ ] 1.4 Open a test PR that touches only `README.md`. Verify that no heavy jobs run (the paths filter works). Then open one that touches `frontend/`, and verify that the frontend job runs and passes.

## 2. Docs

- [x] 2.1 Add a "CI" note to `README.md`: what runs, and how to make the checks required in branch protection. Verify that the instructions match the GitHub UI.

## Workflow follow-up

- The repository owner makes the `frontend` and `openspec` checks required on `master` in GitHub settings.
