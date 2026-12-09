import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

export interface SalaryActionsData {
  title: string;
}

export type SalaryActionsResult = 'edit' | 'remove';

@Component({
  selector: 'app-salary-actions-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './salary-actions.sheet.html',
  styleUrl: './salary-prompt.sheet.scss',
})
export class SalaryActionsSheet {
  private readonly ref = inject<MatBottomSheetRef<SalaryActionsSheet, SalaryActionsResult>>(MatBottomSheetRef);
  protected readonly data = inject<SalaryActionsData>(MAT_BOTTOM_SHEET_DATA);

  protected pick(result: SalaryActionsResult | undefined): void {
    this.ref.dismiss(result);
  }
}
