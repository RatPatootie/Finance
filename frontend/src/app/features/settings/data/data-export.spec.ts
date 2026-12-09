import { TestBed } from '@angular/core/testing';
import { CategoryRepository } from '../../../core/db/category.repository';
import { ExpenseRepository } from '../../../core/db/expense.repository';
import { until } from '../../../core/db/testing';
import { ExcelExportService } from '../../../core/export/excel-export.service';
import { ExportPeriod } from '../../../core/export/export-rows';
import { Toast } from '../../../core/ui/toast';
import { settingsHarness } from '../settings.testing';
import { DataSettingsPage } from './data-settings.page';
import { ExportPeriodSheet } from './export-period.sheet';

describe('Data page Excel export', () => {
  const h = settingsHarness();

  const withExpenses = async () => {
    await h.settings().setPayday(25);
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    const [food] = await h.db.categories.orderBy('sortOrder').toArray();
    const repo = TestBed.inject(ExpenseRepository);
    for (const date of ['2026-09-12', '2026-10-30', '2026-11-20']) await repo.add({ amountKopecks: 1000, categoryId: food.id, date });
  };
  const button = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[data-testid="row-export"]')!;
  const toast = () => TestBed.inject(Toast).show as ReturnType<typeof vi.fn>;

  it('is disabled with "No expenses yet" when there are none', async () => {
    const { el, text, settle } = await h.setup(DataSettingsPage);
    await settle(() => text('row-export') === 'No expenses yet');
    expect(button(el).disabled).toBe(true);
  });

  it('offers this and the previous period, the months with expenses and all time, then exports the pick', async () => {
    const { el, settle, tap } = await h.setup(DataSettingsPage, withExpenses);
    await settle(() => !button(el).disabled);
    const exported = vi.spyOn(TestBed.inject(ExcelExportService), 'export').mockResolvedValue('shared');
    h.answer({ id: 'current', label: '', range: { from: '2026-10-25', to: '2026-11-24' } });
    tap('row-export');
    await until(() => exported.mock.calls.length, (n) => n > 0);
    expect(h.open.mock.calls[0][0]).toBe(ExportPeriodSheet);
    const labels = (h.open.mock.calls[0][1].data as ExportPeriod[]).map((p) => p.label);
    expect(labels).toEqual([
      'This period (25 Oct – 24 Nov)',
      'Previous period (25 Sep – 24 Oct)',
      'November 2026',
      'October 2026',
      'September 2026',
      'All time',
    ]);
    expect(exported).toHaveBeenCalledWith({ from: '2026-10-25', to: '2026-11-24' });
  });

  it('closing the period sheet exports nothing', async () => {
    const { el, settle, tap } = await h.setup(DataSettingsPage, withExpenses);
    await settle(() => !button(el).disabled);
    const exported = vi.spyOn(TestBed.inject(ExcelExportService), 'export');
    tap('row-export');
    await until(() => h.open.mock.calls.length, (n) => n > 0);
    await new Promise((r) => setTimeout(r, 20));
    expect(exported).not.toHaveBeenCalled();
  });

  it('shows an error when the Excel library cannot be loaded', async () => {
    const { el, settle, tap } = await h.setup(DataSettingsPage, withExpenses);
    await settle(() => !button(el).disabled);
    vi.spyOn(TestBed.inject(ExcelExportService), 'export').mockRejectedValue(new TypeError('Failed to fetch dynamically imported module'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    h.answer({ id: 'all', label: 'All time', range: { from: '2026-09-12', to: '2026-11-24' } });
    tap('row-export');
    await until(() => toast().mock.calls.length, (n) => n > 0);
    expect(toast().mock.calls[0][0]).toBe("Couldn't create the Excel file. Try again.");
  });
});
