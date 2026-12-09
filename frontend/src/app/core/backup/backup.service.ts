import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { CLOCK } from '../date/clock';
import { kyivDateKey } from '../date/kyiv-date';
import { FINANCE_DB } from '../db/finance-db';
import { FileSharer, ShareResult } from '../files/share-file';
import { Backup, BackupData, BackupError, buildBackup, MergePlan, parseBackup, planMerge, Result } from './backup';

export type ExportResult = ShareResult;

export interface RestoreCheck {
  backup: Backup;
  plan: MergePlan;
}

const LAST_BACKUP_KEY = 'finance.lastBackupAt';

@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly db = inject(FINANCE_DB);
  private readonly clock = inject(CLOCK);
  private readonly sharer = inject(FileSharer);
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  private readonly _lastBackupAt = signal<string | null>(this.storage?.getItem(LAST_BACKUP_KEY) ?? null);

  readonly lastBackupAt = this._lastBackupAt.asReadonly();

  async export(): Promise<ExportResult> {
    const now = this.clock();
    const backup = buildBackup(await this.readAll(), now);
    const file = new File([JSON.stringify(backup)], `finance-backup-${kyivDateKey(now)}.json`, { type: 'application/json' });
    const result = await this.sharer.shareOrDownload(file);
    if (result === 'cancelled') return result;
    const at = now.toISOString();
    this.storage?.setItem(LAST_BACKUP_KEY, at);
    this._lastBackupAt.set(at);
    return result;
  }

  async check(text: string): Promise<Result<RestoreCheck, BackupError>> {
    const parsed = parseBackup(text);
    if (!parsed.ok) return parsed;
    return { ok: true, value: { backup: parsed.value, plan: planMerge(await this.readAll(), parsed.value.data) } };
  }

  restore(backup: Backup): Promise<MergePlan> {
    const db = this.db;
    return db.transaction('rw', [db.expenses, db.categories, db.settings, db.salaries], async () => {
      const plan = planMerge(await this.readAll(), backup.data);
      const { expenses, categories, settings, salaries } = plan.writes;
      if (expenses.length) await db.expenses.bulkPut(expenses);
      if (categories.length) await db.categories.bulkPut(categories);
      if (settings.length) await db.settings.bulkPut(settings);
      if (salaries.length) await db.salaries.bulkPut(salaries);
      return plan;
    });
  }

  private async readAll(): Promise<BackupData> {
    const [expenses, categories, settings, salaries] = await Promise.all([
      this.db.expenses.toArray(),
      this.db.categories.toArray(),
      this.db.settings.toArray(),
      this.db.salaries.toArray(),
    ]);
    return { expenses, categories, settings, salaries };
  }
}
