import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MergePlan } from '../../../core/backup/backup';

@Component({
  selector: 'app-restore-backup-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './restore-backup.sheet.html',
  styleUrl: './restore-backup.sheet.scss',
})
export class RestoreBackupSheet {
  private readonly ref = inject<MatBottomSheetRef<RestoreBackupSheet, boolean>>(MatBottomSheetRef);
  protected readonly plan = inject<MergePlan>(MAT_BOTTOM_SHEET_DATA);
  protected readonly changes = this.plan.added + this.plan.updated;

  protected close(restore: boolean): void {
    this.ref.dismiss(restore);
  }
}
