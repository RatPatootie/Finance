import { inject, Injectable } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { BudgetService } from '../../../core/budget/budget.service';
import { TodayService } from '../../../core/date/today.service';
import { FINANCE_DB } from '../../../core/db/finance-db';
import { SettingsRepository } from '../../../core/db/settings.repository';
import { ExcelExportService } from '../../../core/export/excel-export.service';
import { ExportPeriod, exportPeriods } from '../../../core/export/export-rows';
import { Toast } from '../../../core/ui/toast';
import { ExportPeriodSheet } from './export-period.sheet';

@Injectable({ providedIn: 'root' })
export class DataExport {
  private readonly db = inject(FINANCE_DB);
  private readonly excel = inject(ExcelExportService);
  private readonly budget = inject(BudgetService);
  private readonly settings = inject(SettingsRepository).settings;
  private readonly today = inject(TodayService).today;
  private readonly sheet = inject(MatBottomSheet);
  private readonly toast = inject(Toast);

  async exportExcel(): Promise<void> {
    const schedule = this.budget.schedule() ?? { payday: this.settings()?.payday ?? 1, salaries: [] };
    const periods = exportPeriods(this.today(), schedule, await this.db.expenses.toArray());
    const ref = this.sheet.open<ExportPeriodSheet, ExportPeriod[], ExportPeriod>(ExportPeriodSheet, {
      data: periods,
      ariaLabel: 'Export to Excel',
    });
    const period = await firstValueFrom(ref.afterDismissed());
    if (!period) return;
    try {
      if ((await this.excel.export(period.range)) === 'downloaded') this.toast.show('Excel file downloaded');
    } catch (err) {
      console.error('Could not export to Excel', err);
      this.toast.show("Couldn't create the Excel file. Try again.", 'OK', 4000);
    }
  }
}
