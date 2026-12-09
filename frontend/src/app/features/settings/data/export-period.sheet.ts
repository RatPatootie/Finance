import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { ExportPeriod } from '../../../core/export/export-rows';

@Component({
  selector: 'app-export-period-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './export-period.sheet.html',
  styleUrl: './export-period.sheet.scss',
})
export class ExportPeriodSheet {
  private readonly ref = inject<MatBottomSheetRef<ExportPeriodSheet, ExportPeriod>>(MatBottomSheetRef);
  protected readonly periods = inject<ExportPeriod[]>(MAT_BOTTOM_SHEET_DATA);

  protected pick(period: ExportPeriod): void {
    this.ref.dismiss(period);
  }
}
