import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import Dexie, { liveQuery } from 'dexie';
import { from } from 'rxjs';
import { formatKyivDate } from '../../../core/date/format';
import { CategoryRepository } from '../../../core/db/category.repository';
import { FINANCE_DB } from '../../../core/db/finance-db';
import { formatBytes } from '../../../core/storage/format-bytes';
import { StorageStatus } from '../../../core/storage/storage-status';
import { SettingsHeader } from '../settings-header';
import { DataBackup } from './data-backup';
import { DataExport } from './data-export';

@Component({
  selector: 'app-data-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsHeader],
  templateUrl: './data-settings.page.html',
  styleUrls: ['../settings-shared.scss', './data-settings.page.scss'],
})
export class DataSettingsPage {
  private readonly db = inject(FINANCE_DB);
  private readonly status = inject(StorageStatus);
  private readonly categories = inject(CategoryRepository).listed;

  protected readonly standalone = this.status.isStandalone;
  protected readonly isProtected = this.status.isProtected;
  protected readonly used = signal<string | null>(null);
  protected readonly expenseCount = toSignal(
    from(liveQuery(() => this.db.expenses.where('[isDeleted+date]').between([0, Dexie.minKey], [0, Dexie.maxKey]).count())),
  );
  protected readonly categoryCount = computed(() => this.categories().length);

  private readonly backup = inject(DataBackup);
  private readonly excel = inject(DataExport);
  protected readonly busy = signal(false);
  protected readonly lastBackup = computed(() => {
    const at = this.backup.lastBackupAt();
    return at ? formatKyivDate(at) : 'Never';
  });

  constructor() {
    void this.status.persisted();
    void this.status.estimate().then((bytes) => this.used.set(formatBytes(bytes)));
  }

  protected backUp(): Promise<void> {
    return this.run(() => this.backup.backUp());
  }

  protected exportExcel(): Promise<void> {
    return this.run(() => this.excel.exportExcel());
  }

  protected async picked(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.run(() => this.backup.restoreFrom(file));
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await task();
    } finally {
      this.busy.set(false);
    }
  }
}
