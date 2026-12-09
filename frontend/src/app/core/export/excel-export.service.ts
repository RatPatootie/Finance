import { inject, Injectable } from '@angular/core';
import type { CellObject, WorkSheet } from 'xlsx';
import { DateKey } from '../date/kyiv-date';
import { FINANCE_DB } from '../db/finance-db';
import { DEFAULT_SETTINGS } from '../db/models';
import { FileSharer, ShareResult } from '../files/share-file';
import { DateRange } from '../stats/stats';
import { buildExport, ExportData, exportFileName } from './export-rows';

const MONEY = '#,##0.00';
const DATE = 'yyyy-mm-dd';
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

type Cell = CellObject | string | null;

@Injectable({ providedIn: 'root' })
export class ExcelExportService {
  private readonly db = inject(FINANCE_DB);
  private readonly sharer = inject(FileSharer);

  async export(range: DateRange): Promise<ShareResult> {
    const [records, categories, settings] = await Promise.all([
      this.db.expenses.toArray(),
      this.db.categories.toArray(),
      this.db.settings.get('budget'),
    ]);
    const file = await this.workbook(buildExport(records, categories, settings ?? DEFAULT_SETTINGS, range));
    return this.sharer.shareOrDownload(file);
  }

  async workbook(data: ExportData): Promise<File> {
    const XLSX = await import('xlsx');
    const sheet = (rows: Cell[][], widths: number[]): WorkSheet => {
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = widths.map((wch) => ({ wch }));
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 0, c: widths.length - 1 } }) };
      return ws;
    };
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      sheet(
        [
          ['Date', 'Category', 'Amount (₴)', 'Type', 'In daily budget'],
          ...data.expenses.map((e) => [date(e.date), e.category, money(e.amount), e.type, e.inBudget ? 'Yes' : 'No']),
        ],
        [12, 20, 14, 10, 16],
      ),
      'Expenses',
    );
    XLSX.utils.book_append_sheet(
      wb,
      sheet(
        [
          ['Category', 'Amount (₴)', 'Share'],
          ...data.spending.map((c) => [c.name, money(c.amount), percent(c.share ?? 0)]),
          ['Total', money(data.spendingTotal), null],
          ...(data.frozen.length ? [[null, null, null], ['Frozen', null, null], ...data.frozen.map((c) => [c.name, money(c.amount), null])] : []),
        ],
        [20, 14, 8],
      ),
      'By category',
    );
    XLSX.utils.book_append_sheet(
      wb,
      sheet(
        [
          ['Date', 'Budget spending (₴)', 'All spending (₴)', 'Daily limit (₴)'],
          ...data.days.map((d) => [date(d.date), money(d.budgetSpent), money(d.allSpent), d.limit === null ? null : money(d.limit)]),
        ],
        [12, 20, 18, 16],
      ),
      'By day',
    );
    const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer;
    return new File([bytes], exportFileName(data.range), { type: XLSX_TYPE });
  }
}

function money(kopecks: number): CellObject {
  return { t: 'n', v: kopecks / 100, z: MONEY };
}

function percent(share: number): CellObject {
  return { t: 'n', v: share, z: '0%' };
}

// Excel day serial from the Kyiv date parts, so the device time zone never shifts the day.
function date(key: DateKey): CellObject {
  const [y, m, d] = key.split('-').map(Number);
  return { t: 'n', v: (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86_400_000, z: DATE };
}
