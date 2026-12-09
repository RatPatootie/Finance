# Design

## Context

- `core/stats/stats.ts` has `periodRange`, `categoryShares` and `dailyBars`. `core/budget/budget.ts` has `dailyLimit`, `isCounted` and `spentOn`. Export reuses them, so the file matches the statistics screen.
- Money is integer kopecks; dates are `DateKey` (`YYYY-MM-DD`, Kyiv).
- SheetJS CE: the npm `xlsx@0.18.5` is outdated (CVE-2023-30533 and a ReDoS were fixed in later versions, which are published only on cdn.sheetjs.com).

## Goals / Non-Goals

**Goals:** a file that opens correctly in Excel, Numbers and Google Sheets; numbers stay numbers; no cost on app start.

**Non-Goals:** CSV or PDF; charts inside the workbook; importing from Excel.

## Decisions

1. **Pure row builder:** `buildExport(records, categories, settings, range)` returns plain arrays for the three sheets. Unit tests cover it without SheetJS.
2. **Cells:**
   - amounts: `kopecks / 100` as numbers with format `#,##0.00`;
   - dates: real Excel dates, built from the `DateKey` parts (not from a `Date` in the device time zone), with format `yyyy-mm-dd`;
   - share: a number with format `0%`;
   - a header row on each sheet, with an autofilter and column widths. SheetJS CE does not write frozen panes to .xlsx (only `rightToLeft` in `sheetView`), so the header is not frozen.
3. **SheetJS install:** `npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` (the version is pinned in the lockfile). Load it with `await import('xlsx')` inside the export service, which makes it a separate lazy chunk. `ngsw-config.json` already prefetches `/*.js`, so the chunk is cached for offline use.
   - *Alternative: `write-excel-file`* (smaller). Rejected for now: SheetJS is the project's chosen stack; we can revisit if the chunk size matters.
4. **Months list:** the distinct `YYYY-MM` of non-deleted expense dates, newest first.
5. **Sharing:** the same helper as backup (`shareOrDownload(file)`): `canShare({files})`, then `share`, with an `AbortError` ignored; otherwise an object URL download. The helper is `FileSharer` in `core/files/share-file.ts`, moved out of the backup service so both use it.

## Risks / Trade-offs

- [The SheetJS chunk is large (about 400 KB raw, about 130 KB gzip)] → it loads only on export and is prefetched for offline use by the existing `/*.js` asset group.
- [A wrong time zone shifts dates] → dates are built from `DateKey` strings, never from `new Date()` in local time, and tests check it.

## Migration Plan

No stored data changes.
