import { inject, Injectable } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';
import { BackupError, MergePlan } from '../../../core/backup/backup';
import { BackupService } from '../../../core/backup/backup.service';
import { Toast } from '../../../core/ui/toast';
import { RestoreBackupSheet } from './restore-backup.sheet';

const PARSE_MESSAGES: Record<BackupError, string> = {
  'not-backup': 'This file is not a Finance backup.',
  'newer-version': 'This backup is from a newer version. Update the app first.',
  damaged: 'This backup file is damaged. Nothing was changed.',
};

@Injectable({ providedIn: 'root' })
export class DataBackup {
  private readonly backup = inject(BackupService);
  private readonly sheet = inject(MatBottomSheet);
  private readonly toast = inject(Toast);

  readonly lastBackupAt = this.backup.lastBackupAt;

  async backUp(): Promise<void> {
    try {
      const result = await this.backup.export();
      if (result === 'downloaded') this.toast.show('Backup downloaded');
    } catch (err) {
      console.error('Could not make a backup', err);
      this.toast.show("Couldn't make a backup.", 'OK', 4000);
    }
  }

  async restoreFrom(file: File): Promise<void> {
    const check = await this.backup.check(await file.text());
    if (!check.ok) {
      this.toast.show(PARSE_MESSAGES[check.error], 'OK', 5000);
      return;
    }
    const ref = this.sheet.open<RestoreBackupSheet, MergePlan, boolean>(RestoreBackupSheet, {
      data: check.value.plan,
      ariaLabel: 'Restore from backup',
    });
    if ((await firstValueFrom(ref.afterDismissed())) !== true) return;
    try {
      const plan = await this.backup.restore(check.value.backup);
      this.toast.show(`Restored: ${plan.added} new, ${plan.updated} updated`, 'OK', 4000);
    } catch (err) {
      console.error('Could not restore a backup', err);
      this.toast.show("Couldn't restore. Nothing was changed.", 'OK', 5000);
    }
  }
}
