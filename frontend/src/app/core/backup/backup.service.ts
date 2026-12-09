import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { CLOCK } from '../date/clock';
import { kyivDateKey } from '../date/kyiv-date';
import { FINANCE_DB } from '../db/finance-db';
import { Backup, BackupData, BackupError, buildBackup, MergePlan, parseBackup, planMerge, Result } from './backup';

export interface BackupEnv {
  canShare(data: ShareData): boolean;
  share(data: ShareData): Promise<void>;
  download(file: File): void;
}

export const BACKUP_ENV = new InjectionToken<BackupEnv>('BACKUP_ENV', {
  providedIn: 'root',
  factory: () => {
    const doc = inject(DOCUMENT);
    const nav = doc.defaultView?.navigator;
    return {
      canShare: (data) => !!nav?.canShare?.(data),
      share: (data) => nav!.share(data),
      download: (file) => {
        const url = URL.createObjectURL(file);
        const a = doc.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
    };
  },
});

export type ExportResult = 'shared' | 'downloaded' | 'cancelled';

export interface RestoreCheck {
  backup: Backup;
  plan: MergePlan;
}

const LAST_BACKUP_KEY = 'finance.lastBackupAt';

@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly db = inject(FINANCE_DB);
  private readonly clock = inject(CLOCK);
  private readonly env = inject(BACKUP_ENV);
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  private readonly _lastBackupAt = signal<string | null>(this.storage?.getItem(LAST_BACKUP_KEY) ?? null);

  readonly lastBackupAt = this._lastBackupAt.asReadonly();

  async export(): Promise<ExportResult> {
    const now = this.clock();
    const backup = buildBackup(await this.readAll(), now);
    const file = new File([JSON.stringify(backup)], `finance-backup-${kyivDateKey(now)}.json`, { type: 'application/json' });
    let result: ExportResult;
    if (this.env.canShare({ files: [file] })) {
      try {
        await this.env.share({ files: [file] });
        result = 'shared';
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return 'cancelled';
        throw err;
      }
    } else {
      this.env.download(file);
      result = 'downloaded';
    }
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
