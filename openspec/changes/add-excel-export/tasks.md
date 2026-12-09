# Tasks

## 1. Rows

- [x] 1.1 Add `core/export/export-rows.ts` with `buildExport` and `exportPeriods`. Verify with unit tests for every scenario of "Spreadsheet contents" and "Choosing what to export": deleted left out, Frozen and Return types, shares adding up to 100%, By day including empty days, the limit missing, a removed category, and a payday of 31 in February.
- [x] 1.2 Add `exportFileName(range)`. Verify with unit tests for a period and for all time.

## 2. Workbook

- [x] 2.1 Install SheetJS CE from the CDN tarball, and check that `npm ci` works from the lockfile. Verify that `npm audit` shows no `xlsx` advisories.
- [x] 2.2 Add `ExcelExportService`: dynamic import, three sheets, number and date formats, and header rows with an autofilter (SheetJS CE cannot freeze panes). Verify with a spec that writes the workbook and reads it back with SheetJS, checking that cell types are numbers and dates and that the formats are set.
- [x] 2.3 Add the share-or-download helper (or reuse the one from backup). Verify with specs that `AbortError` is ignored and that the download is used when `canShare` is false.

## 3. UI

- [x] 3.1 Add the "Export to Excel" row (disabled with "No expenses yet" when empty) and the period sheet. Verify with specs for "Period choices" and "Nothing to export".
- [x] 3.2 Add an error toast when the library fails to load. Verify with a spec for "Export fails".
- [ ] 3.3 Open an exported file in Numbers on iPhone, and in Excel or Google Sheets on desktop. Verify that dates sort as dates and amounts sum, and attach screenshots to the PR.

## 4. Integration

- [x] 4.1 Run `ng test` and `ng build`. Verify that the main bundle is unchanged, apart from the Data page chunk, and that `xlsx` is in its own lazy chunk.
