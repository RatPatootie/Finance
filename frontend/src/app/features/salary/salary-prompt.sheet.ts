import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { formatDayLabel } from '../../core/date/format';
import { DateKey } from '../../core/date/kyiv-date';

export interface SalaryPromptData {
  payday: DateKey;
}

@Component({
  selector: 'app-salary-prompt-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './salary-prompt.sheet.html',
  styleUrl: './salary-prompt.sheet.scss',
})
export class SalaryPromptSheet {
  private readonly ref = inject<MatBottomSheetRef<SalaryPromptSheet, 'add'>>(MatBottomSheetRef);
  protected readonly data = inject<SalaryPromptData>(MAT_BOTTOM_SHEET_DATA);
  protected readonly paydayLabel = formatDayLabel(this.data.payday);

  protected add(): void {
    this.ref.dismiss('add');
  }

  protected later(): void {
    this.ref.dismiss(undefined);
  }
}
