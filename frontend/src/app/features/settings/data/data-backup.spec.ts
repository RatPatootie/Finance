import { TestBed } from '@angular/core/testing';
import { BudgetService } from '../../../core/budget/budget.service';
import { BackupService } from '../../../core/backup/backup.service';
import { buildBackup } from '../../../core/backup/backup';
import { CategoryRepository } from '../../../core/db/category.repository';
import { DEFAULT_SETTINGS, Expense } from '../../../core/db/models';
import { until } from '../../../core/db/testing';
import { Toast } from '../../../core/ui/toast';
import { settingsHarness } from '../settings.testing';
import { DataSettingsPage } from './data-settings.page';
import { RestoreBackupSheet } from './restore-backup.sheet';

describe('Data page backup', () => {
  const h = settingsHarness();
  afterEach(() => localStorage.removeItem('finance.lastBackupAt'));

  const expense = (id: string, updatedAt: string, amountKopecks = 1000): Expense => ({
    id,
    amountKopecks,
    categoryId: 'c1',
    date: '2026-11-20',
    createdAt: updatedAt,
    updatedAt,
    isDeleted: 0,
  });
  const fileOf = (value: unknown) => new File([typeof value === 'string' ? value : JSON.stringify(value)], 'backup.json');

  async function pick(el: HTMLElement, file: File) {
    const input = el.querySelector<HTMLInputElement>('[data-testid="restore-input"]')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  const toast = () => TestBed.inject(Toast).show as ReturnType<typeof vi.fn>;

  it('reads "Never" before the first backup', async () => {
    const { text, settle } = await h.setup(DataSettingsPage);
    await settle(() => text('row-last-backup') === 'Never');
  });

  it('Back up now makes a backup and shows its day', async () => {
    const { text, settle, tap } = await h.setup(DataSettingsPage);
    const service = TestBed.inject(BackupService);
    const exported = vi.spyOn(service, 'export').mockImplementation(async () => {
      localStorage.setItem('finance.lastBackupAt', '2026-12-09T18:00:00.000Z');
      (service as unknown as { _lastBackupAt: { set(v: string): void } })._lastBackupAt.set('2026-12-09T18:00:00.000Z');
      return 'shared';
    });
    tap('row-backup');
    await settle(() => text('row-last-backup') === '9 Dec 2026');
    expect(exported).toHaveBeenCalledTimes(1);
  });

  it('shows an error toast when the backup fails', async () => {
    const { tap } = await h.setup(DataSettingsPage);
    vi.spyOn(TestBed.inject(BackupService), 'export').mockRejectedValue(new Error('no'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    tap('row-backup');
    await until(() => toast().mock.calls.length, (n) => n > 0);
    expect(toast().mock.calls[0][0]).toBe("Couldn't make a backup.");
  });

  for (const [name, content, message] of [
    ['Not a backup', 'GIF89a', 'This file is not a Finance backup.'],
    ['Not a backup (other JSON)', { items: [1] }, 'This file is not a Finance backup.'],
    ['Newer format', { format: 'finance-backup', version: 9 }, 'This backup is from a newer version. Update the app first.'],
    [
      'Broken record',
      buildBackup({ expenses: [expense('A', '2026-11-20T10:00:00.000Z', -500)], categories: [], settings: [], salaries: [] }, new Date()),
      'This backup file is damaged. Nothing was changed.',
    ],
  ] as const) {
    it(`${name}: says so and changes nothing`, async () => {
      const { el } = await h.setup(DataSettingsPage);
      await pick(el, fileOf(content));
      await until(() => toast().mock.calls.length, (n) => n > 0);
      expect(toast().mock.calls[0][0]).toBe(message);
      expect(h.open).not.toHaveBeenCalled();
      expect(await h.db.expenses.count()).toBe(0);
    });
  }

  it('shows the summary first; Cancel changes nothing', async () => {
    const monday = '2026-12-07T10:00:00.000Z';
    const tuesday = '2026-12-08T10:00:00.000Z';
    const { el } = await h.setup(DataSettingsPage, async () => {
      await h.db.expenses.bulkPut([expense('A', monday), expense('B', monday)]);
    });
    const backup = buildBackup({ expenses: [expense('A', tuesday, 2000), expense('B', monday), expense('C', monday)], categories: [], settings: [], salaries: [] }, new Date());
    h.answer(false);
    await pick(el, fileOf(backup));
    await until(() => h.open.mock.calls.length, (n) => n > 0);
    expect(h.open.mock.calls[0][0]).toBe(RestoreBackupSheet);
    expect(h.open.mock.calls[0][1].data).toMatchObject({ added: 1, updated: 1, skipped: 1 });
    await new Promise((r) => setTimeout(r, 30));
    expect(await h.db.expenses.count()).toBe(2);
    expect((await h.db.expenses.get('A'))!.amountKopecks).toBe(1000);
  });

  it('restoring updates the balance on home without a reload', async () => {
    const { el } = await h.setup(DataSettingsPage, () => TestBed.inject(CategoryRepository).seedDefaultsIfEmpty());
    const budget = TestBed.inject(BudgetService);
    const settings = { ...DEFAULT_SETTINGS, balanceKopecks: 1_200_000, balanceSetAt: '2026-11-20T07:00:00.000Z', balanceDate: '2026-11-20' as const, updatedAt: '2026-11-20T07:00:00.000Z' };
    const [cat] = await h.db.categories.toArray();
    const backup = buildBackup({ expenses: [{ ...expense('A', '2026-11-21T10:00:00.000Z', 50_000), categoryId: cat.id, date: '2026-11-21' }], categories: [], settings: [settings], salaries: [] }, new Date());
    h.answer(true);
    await pick(el, fileOf(backup));
    await until(
      () => {
        TestBed.tick();
        return budget.budget()?.balance;
      },
      (b) => b === 1_150_000,
    );
    await until(() => toast().mock.calls.length, (n) => n > 0);
    expect(toast().mock.calls[0][0]).toBe('Restored: 2 new, 0 updated');
  });

  it('a failed restore says nothing was changed', async () => {
    const { el } = await h.setup(DataSettingsPage);
    vi.spyOn(TestBed.inject(BackupService), 'restore').mockRejectedValue(new Error('disk'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    h.answer(true);
    await pick(el, fileOf(buildBackup({ expenses: [expense('A', '2026-11-21T10:00:00.000Z')], categories: [], settings: [], salaries: [] }, new Date())));
    await until(() => toast().mock.calls.length, (n) => n > 0);
    expect(toast().mock.calls[0][0]).toBe("Couldn't restore. Nothing was changed.");
  });
});
