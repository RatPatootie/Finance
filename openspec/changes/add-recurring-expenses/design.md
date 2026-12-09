# Design

## Context

- Dexie `FinanceDb` is at version 2. `add-client-sync` plans version 3; this change takes the **next free version** when it is implemented.
- `ExpenseRepository` adds expenses with `crypto.randomUUID()` and `nextTimestamp`. `CategoryRepository` moves expenses when a category is removed.
- Day logic is in Kyiv time (`core/date/kyiv-date`). The budget uses `isCounted`, which follows the category's `inDailyBudget`.

## Goals / Non-Goals

**Goals:** catch-up with no duplicates, even across app restarts and (later) two synced devices; pure date logic with full tests.

**Non-Goals:**
- weekly or yearly schedules (monthly covers rent, bills and subscriptions; weekly can come later);
- income or recurring top-ups;
- notifications before a payment;
- Frozen categories.

## Decisions

### 1. The record

```ts
interface RecurringPayment {
  id: string; name: string; amountKopecks: number; categoryId: string;
  dayOfMonth: number;          // 1–31
  startMonth: string;          // 'YYYY-MM'
  endMonth?: string;           // 'YYYY-MM', inclusive
  isPaused: Flag;
  activeFrom: DateKey;         // start day, or the resume day after a pause
  updatedAt: string; isDeleted: Flag;
}
```

- The table is `recurring: 'id, updatedAt'`.
- The expense gets an optional `recurringId?: string` (not indexed).

### 2. Deterministic occurrence ids (no duplicates)
- The expense id is a UUID v5, made from the namespace `recurring` and the name `${paymentId}:${date}`, via `crypto.subtle.digest('SHA-1')`.
- The generator does `bulkGet(ids)` and adds only the missing ones, so a deleted (soft-deleted) or edited occurrence is never re-added or touched.
- Two synced devices produce the same id for the same occurrence, so sync merges them rather than duplicating.
- *Alternative: a `lastGeneratedDate` per payment.* Rejected on its own: it is fragile across devices and does not protect against deletion. The deterministic id is the real guard.

### 3. The pure due-date function
- `occurrences(payment, today): DateKey[]` covers every month from `max(startMonth, month(activeFrom))` to `min(endMonth, month(today))`.
- The day is `min(dayOfMonth, daysInMonth)`. A date is kept if it is ≥ `activeFrom` and ≤ `today`. A paused payment returns `[]`.
- It reuses `daysInMonth` from `core/budget`.

### 4. Pausing
- Pausing sets `isPaused = 1`. Resuming sets `isPaused = 0` and `activeFrom = today`, so the paused months are never caught up.
- Editing the amount, day or category does not change `activeFrom`. Already-added occurrences keep their own values, since they are separate expense rows.

### 5. When it runs
- `RecurringGenerator.run()` runs on app start, after the database is open, and on `visibilitychange` to visible.
- It is guarded so only one run happens at a time, and it is cheap when nothing is due (a few `bulkGet` lookups).
- It writes in one transaction and then shows a toast with the count. Expenses are created with `createdAt = updatedAt = now`.

### 6. Category removal
In `CategoryRepository.remove(id, moveTo)`, in the same transaction, set `categoryId = moveTo` and a new `updatedAt` on the payments of that category.

### 7. UI
- Budget page row → route `settings/budget/recurring` (a list page), plus a payment sheet with name, the amount keypad (the existing `AmountSheet`), a category picker filtered to active Normal categories, day, start and end month, and pause, in the style of the existing sheets.

## Risks / Trade-offs

- [A wrong device date adds payments early] → only days ≤ today are added, and the user can delete them; they are never re-added.
- [A payment added with a start far in the past creates many expenses at once] → the sheet shows "This will add N past payments" before saving when N > 0.
- [The Dexie version clashes with `add-client-sync`] → whichever is implemented second bumps to the next version. Both are additive with no upgrade callbacks.

## Migration Plan

- A new Dexie version adds the `recurring` table, with no upgrade callback.
- The expense `recurringId` field is optional, so old expenses are read unchanged.
- A spec opens a database written by the previous version, upgrades it, and checks every row is unchanged and the new table is empty.
- Rollback: an older build cannot open a newer-version database, so rollback builds must keep the new version declared.
