# Finance

A personal finance tracker for iPhone. It's free, with no ads and no subscriptions. It runs as an offline-first PWA: every write goes to the device first, and the backend is used only for sync and backup.

> **Status:** early development. Quick entry, the daily limit, categories, frozen money and the week view work offline in the app; the rest is planned. Work is tracked as OpenSpec changes (see [Roadmap](#roadmap)).

## Features

Done:
- Add an expense in 2 steps: type the amount, tap a category tile, and it's saved (the date defaults to today in Kyiv time; you can pick a past day). Up to 8 tiles fit on the screen; with more categories it shows the 7 you used most in the last 60 days plus a More tile, which opens every category with a search field
- Today's expenses with a day total (the 3 newest on the home screen, with Show all); tap one to edit it, or delete it (trash button or swipe left) with Undo
- Categories: five to start with (Food, Transport, Health, Shopping, Fun); add, rename and remove them in Settings, and give each an emoji icon (without one the tile shows the first letter), and removing one moves its records to another category or to "Other"; a category can be left out of the daily budget (it still comes off the balance)
- Frozen categories set money aside: frozen records are always listed on their day, never count as spending, and are kept out of the balance shown on the home screen; you can return them in Settings
- Week strip on the home screen: 7 days, each green when that day's spending stayed within that day's limit (also with no spending) and red when it went over, arrows or a swipe to switch weeks (the new week slides in); tap a day to show and edit its records and what was left that day (the add button then adds to that day); tap the week's dates to open the whole month in the same colours, go back by arrow or swipe, and tap a day to jump to it
- Statistics (the chart icon next to the gear): one pay period at a time with arrows to earlier ones — what you spent, the average a day and how that compares with the same days of the period before, a donut and list of spending by category (frozen money left out), and a bar for each day against its daily limit
- Budget card: swipe or tap the balance to flip it (it turns with your finger) to the pay period (payday to payday): days to payday, time against money spent, whether you are under or over pace, the top three categories and frozen money
- Home screen, top to bottom: your balance and how much is left for today (green, yellow at 80 % of the daily limit, red when over), the add button, the week strip and the chosen day's list
- Settings: a short list of sections (Budget, Categories, Frozen money, Security), each with a summary and its own page. Budget holds the current balance, monthly income, payday, and the daily share of income (the % of income for everyday spending), typed on a keypad (balance and income also with + − × ÷ = so you can add up several accounts); new expenses come off the balance and income is added on payday
- App lock (off by default, turn it on in Settings): a 4–6 digit PIN and, where the phone supports it, Face ID / Touch ID. Once unlocked the app stays open for 7 days. After 5 wrong PINs you wait 30 s, doubling up to 15 min. Changing the PIN, removing Face ID or turning the lock off needs the PIN or Face ID. It is a privacy lock, not encryption: the data on the phone is not encrypted, and a forgotten PIN can't be reset unless Face ID was added (the only other way back is clearing the site's data, which deletes your records)
- Works fully offline; data is stored on the device (IndexedDB)

> On iPhone, use **Share → Add to Home Screen**. Safari can clear the data of websites you haven't opened for a while, and an installed app is kept safer. Backend sync (planned) will be the real backup.

Planned:
- More statistics: a forecast and a category filter
- Export to Excel or JSON

## How the numbers work

| Value | Formula |
|---|---|
| Shown balance | balance − frozen amounts |
| Daily limit | monthly income × daily share % ÷ days in the current month (rounded down to kopecks) |
| Budget period | from payday to the day before the next payday |
| Available today | sum of the daily limits since the period started − budget spending before today (savings and overspending carry over) |
| Left for today | available today − spent today (frozen records and categories left out of the budget are not budget spending) |
| Forecast | average daily spend over the last 7 days × days left |
| Status | green / yellow / red |

- Money is stored as integer **kopecks** on the client and as `decimal` on the backend.
- Day boundaries use the **Europe/Kyiv** time zone.

## Tech stack

**Frontend:** [`frontend/`](frontend/)
- Angular 22 PWA (standalone components, signals) with a service worker
- Angular Material (Azure/Blue palette)
- Dexie.js (IndexedDB) for local storage
- ngx-echarts for charts, SheetJS for Excel export *(planned)*
- Vitest for tests (with `fake-indexeddb` for database tests)

**Backend:** [`backend/`](backend/)
- .NET 10 Minimal API (`FinanceApp.Api`)
- EF Core with migrations and `EnableRetryOnFailure()` *(planned)*
- Azure App Service Easy Auth, single user *(planned)*

**Sync model** *(planned)*: the client generates Guid ids, and each record has `UpdatedAt` and `IsDeleted`. The last write wins.

## Repository layout

```
openspec/            specs and change proposals (OpenSpec)
frontend/            Angular PWA
backend/             .NET 10 Minimal API
.github/workflows/   CI/CD (planned)
```

## Getting started

Requirements: Node.js with npm 11, and the .NET 10 SDK.

**Frontend:**

```powershell
cd frontend
npm install
npm start          # http://localhost:4200
```

```powershell
npm test -- --watch=false   # unit tests (Vitest), single run
npm run build               # production build in frontend/dist
```

The service worker (offline mode) only runs in a production build. To try it locally:

```powershell
npm run build
npx http-server dist/frontend/browser -p 8080 -c-1
```

**Backend:**

```powershell
cd backend
dotnet run         # http://localhost:5286
```

## CI

`.github/workflows/ci.yml` runs on every pull request to `master` and every push to `master`. A `changes` job looks at the changed paths, so a run only does the work it needs:

| Job | Runs when | What it does |
|---|---|---|
| `frontend` | `frontend/**` changes | `npm ci`, `npm run test:ci` (all tests once, headless), `npm run build` |
| `openspec` | `openspec/**` changes | `openspec validate --all --strict` |
| `backend` | `backend/**` changes | `dotnet test` once a `*Tests.csproj` exists, `dotnet build` until then |

A change to the workflow itself runs all three. A job that doesn't run is reported as skipped, which GitHub treats as passing.

To make a red check block merging: on GitHub open **Settings → Branches**, add a branch protection rule (or a ruleset under **Settings → Rules → Rulesets**) for `master`, turn on **Require status checks to pass before merging**, and add `frontend` and `openspec` (they appear in the list after the workflow has run once).

## Hosting (target: $0/month on Azure)

| Part | Service |
|---|---|
| Frontend | Azure Static Web Apps (Free) |
| Backend | App Service F1 (60 CPU-min/day, 5–20 s cold start), or Container Apps with an image in GHCR |
| Database | Azure SQL free offer (100,000 vCore-s/month, 32 GB, auto-pause, about 1 min to wake) |
| Guardrail | $1 budget alert in Cost Management |

CI/CD runs on GitHub Actions, with `paths:` filters so that frontend and backend deploy separately.

## Roadmap

Features are built one OpenSpec change at a time (`/opsx:explore` → `/opsx:propose` → `/opsx:apply` → `/opsx:archive`):

1. `add-quick-expense-entry` ✅ done
2. `add-daily-limit` ✅ done
3. `add-category-management`, `add-frozen-amounts`, `add-week-overview` ✅ done
4. `add-statistics`
5. `add-export`
6. Deploy to Static Web Apps and test on iPhone
7. `add-backend-sync`
