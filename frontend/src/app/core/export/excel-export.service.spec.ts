import { TestBed } from '@angular/core/testing';
import * as XLSX from 'xlsx';
import { provideTestDb } from '../db/testing';
import { SHARE_ENV } from '../files/share-file';
import { buildExport } from './export-rows';
import { ExcelExportService } from './excel-export.service';

describe('ExcelExportService', () => {
  const categories = [
    { id: 'food', name: 'Food', sortOrder: 0, isHidden: 0 as const, updatedAt: '2026-11-01T00:00:00.000Z', isDeleted: 0 as const },
    { id: 'vac', name: 'Vacation', type: 'frozen' as const, sortOrder: 1, isHidden: 0 as const, updatedAt: '2026-11-01T00:00:00.000Z', isDeleted: 0 as const },
  ];
  const expense = (id: string, categoryId: string, amountKopecks: number, date: string) => ({
    id,
    categoryId,
    amountKopecks,
    date,
    createdAt: `${date}T09:00:00.000Z`,
    updatedAt: `${date}T09:00:00.000Z`,
    isDeleted: 0 as const,
  });
  const range = { from: '2026-12-01', to: '2026-12-03' };

  function setup() {
    const test = provideTestDb();
    const env = { canShare: vi.fn(() => true), share: vi.fn(async (_data: ShareData) => undefined), download: vi.fn() };
    TestBed.configureTestingModule({ providers: [...test.providers, { provide: SHARE_ENV, useValue: env }] });
    return { db: test.db, env, service: TestBed.inject(ExcelExportService) };
  }

  async function read(file: File) {
    return XLSX.read(await file.arrayBuffer(), { cellNF: true });
  }

  it('writes three sheets with numbers, dates and formats', async () => {
    const { service } = setup();
    const data = buildExport([expense('a', 'food', 8550, '2026-12-01'), expense('b', 'vac', 100_000, '2026-12-02')], categories, { monthlyIncomeKopecks: 3_100_000, dailySharePercent: 40 }, range);
    const file = await service.workbook(data);
    expect(file.name).toBe('finance-2026-12-01_2026-12-03.xlsx');
    const wb = await read(file);
    expect(wb.SheetNames).toEqual(['Expenses', 'By category', 'By day']);

    const ex = wb.Sheets['Expenses'];
    expect(ex['A1'].v).toBe('Date');
    expect(ex['A2']).toMatchObject({ t: 'n', z: 'yyyy-mm-dd' });
    expect(XLSX.SSF.format('yyyy-mm-dd', ex['A2'].v)).toBe('2026-12-01');
    expect(ex['C2']).toMatchObject({ t: 'n', v: 85.5, z: '#,##0.00' });
    expect([ex['D2'].v, ex['E2'].v, ex['D3'].v, ex['E3'].v]).toEqual(['Expense', 'Yes', 'Frozen', 'No']);
    expect(ex['!autofilter']).toBeDefined();

    const cat = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['By category'], { header: 1, raw: true, blankrows: true });
    expect(cat).toEqual([['Category', 'Amount (₴)', 'Share'], ['Food', 85.5, 1], ['Total', 85.5], [], ['Frozen'], ['Vacation', 1000]]);
    expect(wb.Sheets['By category']['C2'].z).toBe('0%');

    const day = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['By day'], { header: 1, raw: true });
    expect(day).toHaveLength(4);
    expect(day[1].slice(1)).toEqual([85.5, 85.5, 400]);
    expect(day[3].slice(1)).toEqual([0, 0, 400]);
  });

  it('leaves the limit cells empty without a daily share', async () => {
    const { service } = setup();
    const wb = await read(await service.workbook(buildExport([], categories, { monthlyIncomeKopecks: 0 }, range)));
    const day = wb.Sheets['By day'];
    expect(day['D2']).toBeUndefined();
    expect(day['B2'].v).toBe(0);
  });

  it('reads the database and shares the file', async () => {
    const { db, env, service } = setup();
    await db.categories.bulkPut(categories);
    await db.expenses.bulkPut([expense('a', 'food', 8550, '2026-12-01'), { ...expense('d', 'food', 1000, '2026-12-01'), isDeleted: 1 as const }]);
    expect(await service.export(range)).toBe('shared');
    const file = env.share.mock.calls[0][0].files![0];
    const rows = XLSX.utils.sheet_to_json<unknown[]>((await read(file)).Sheets['Expenses'], { header: 1 });
    expect(rows).toHaveLength(2);
  });
});
