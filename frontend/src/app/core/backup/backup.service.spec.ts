import { TestBed } from '@angular/core/testing';
import { CLOCK } from '../date/clock';
import { CategoryRepository } from '../db/category.repository';
import { ExpenseRepository } from '../db/expense.repository';
import { FinanceDb } from '../db/finance-db';
import { SalaryRepository } from '../db/salary.repository';
import { SettingsRepository } from '../db/settings.repository';
import { provideTestDb } from '../db/testing';
import { AppLock, LOCK_STORAGE_KEY } from '../security/app-lock';
import { Backup } from './backup';
import { SHARE_ENV, ShareEnv } from '../files/share-file';
import { BackupService } from './backup.service';

describe('BackupService', () => {
  let now: Date;
  let db: FinanceDb;
  let env: { canShare: ReturnType<typeof vi.fn>; share: ReturnType<typeof vi.fn>; download: ReturnType<typeof vi.fn> };

  function setup() {
    localStorage.removeItem('finance.lastBackupAt');
    now = new Date('2026-12-09T18:00:00Z');
    const test = provideTestDb();
    db = test.db;
    env = { canShare: vi.fn(() => true), share: vi.fn(async () => undefined), download: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        ...test.providers,
        { provide: CLOCK, useValue: () => now },
        { provide: SHARE_ENV, useValue: env as ShareEnv },
      ],
    });
    return TestBed.inject(BackupService);
  }

  afterEach(() => localStorage.removeItem(LOCK_STORAGE_KEY));

  async function sharedFile(): Promise<{ name: string; backup: Backup }> {
    const file = env.share.mock.calls.at(-1)![0].files[0] as File;
    return { name: file.name, backup: JSON.parse(await file.text()) };
  }

  async function fill() {
    const cats = TestBed.inject(CategoryRepository);
    await cats.seedDefaultsIfEmpty();
    const [food] = await db.categories.orderBy('sortOrder').toArray();
    const expenses = TestBed.inject(ExpenseRepository);
    for (let i = 0; i < 12; i++) {
      const e = await expenses.add({ amountKopecks: 1000 + i, categoryId: food.id, date: '2026-12-0' + ((i % 9) + 1) });
      if (i < 2) await expenses.softDelete(e.id);
    }
    const settings = TestBed.inject(SettingsRepository);
    await settings.setMonthlyIncome(3_000_000);
    await settings.setPayday(25);
    await settings.setBalance(1_200_000);
    await TestBed.inject(SalaryRepository).add({ amountKopecks: 3_000_000, date: '2026-11-25', forPayday: '2026-11-25' });
  }

  it('shares every record, deleted ones included, named after the day', async () => {
    const service = setup();
    await fill();
    expect(await service.export()).toBe('shared');
    const { name, backup } = await sharedFile();
    expect(name).toBe('finance-backup-2026-12-09.json');
    expect(backup.data.expenses).toHaveLength(12);
    expect(backup.data.expenses.filter((e) => e.isDeleted)).toHaveLength(2);
    expect(backup.data.categories).toHaveLength(await db.categories.count());
    expect(backup.data.settings).toHaveLength(1);
    expect(backup.data.salaries).toHaveLength(1);
    expect(service.lastBackupAt()).toBe('2026-12-09T18:00:00.000Z');
    expect(localStorage.getItem('finance.lastBackupAt')).toBe('2026-12-09T18:00:00.000Z');
  });

  it('keeps lock secrets out of the file', async () => {
    localStorage.removeItem(LOCK_STORAGE_KEY);
    const service = setup();
    await fill();
    await TestBed.inject(AppLock).enable('2580');
    await service.export();
    const file = env.share.mock.calls[0][0].files[0] as File;
    const raw = await file.text();
    const lock = JSON.parse(localStorage.getItem(LOCK_STORAGE_KEY)!);
    const secrets = Object.values(lock.pin).filter((v): v is string => typeof v === 'string' && v.length > 8);
    expect(secrets.length).toBeGreaterThan(0);
    for (const secret of secrets) expect(raw).not.toContain(secret);
    expect(raw).not.toMatch(/"(pin|passkey|unlockedUntil)"/);
  });

  it('an empty app gives an empty expense list', async () => {
    const service = setup();
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    await service.export();
    const { backup } = await sharedFile();
    expect(backup.data.expenses).toEqual([]);
    expect(backup.data.categories.length).toBeGreaterThan(0);
  });

  it('closing the share sheet is not an error and does not set the last backup', async () => {
    const service = setup();
    env.share.mockRejectedValue(Object.assign(new Error('closed'), { name: 'AbortError' }));
    expect(await service.export()).toBe('cancelled');
    expect(service.lastBackupAt()).toBeNull();
  });

  it('downloads when sharing files is not supported', async () => {
    const service = setup();
    env.canShare.mockReturnValue(false);
    expect(await service.export()).toBe('downloaded');
    expect((env.download.mock.calls[0][0] as File).name).toBe('finance-backup-2026-12-09.json');
    expect(service.lastBackupAt()).not.toBeNull();
  });

  async function backupOf(fillDb: () => Promise<void>): Promise<{ backup: Backup; rows: unknown }> {
    const service = setup();
    await fillDb();
    await service.export();
    const rows = await dump(db);
    TestBed.resetTestingModule();
    return { backup: (await sharedFile()).backup, rows };
  }

  async function dump(d: FinanceDb) {
    const by = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id));
    return {
      expenses: by(await d.expenses.toArray()),
      categories: by(await d.categories.toArray()),
      settings: await d.settings.toArray(),
      salaries: by(await d.salaries.toArray()),
    };
  }

  it('round-trips every row into an empty database', async () => {
    const { backup, rows } = await backupOf(fill);
    const service = setup();
    const check = await service.check(JSON.stringify(backup));
    if (!check.ok) throw new Error(check.error);
    expect(check.value.plan.updated).toBe(0);
    await service.restore(check.value.backup);
    expect(await dump(db)).toEqual(rows);
  });

  it('a fresh device with default categories gets everything; a second restore changes nothing', async () => {
    const { backup } = await backupOf(fill);
    const service = setup();
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    const first = await service.restore(backup);
    expect(first.added).toBeGreaterThan(0);
    expect(await db.expenses.count()).toBe(12);
    const second = await service.check(JSON.stringify(backup));
    expect(second.ok && [second.value.plan.added, second.value.plan.updated]).toEqual([0, 0]);
    expect((await service.restore(backup)).writes.expenses).toEqual([]);
  });

  it('keeps newer data on the phone and records only on the phone', async () => {
    const { backup } = await backupOf(fill);
    const service = setup();
    await service.restore(backup);
    const target = backup.data.expenses.find((e) => !e.isDeleted)!;
    now = new Date('2026-12-10T10:00:00Z');
    await TestBed.inject(ExpenseRepository).update(target.id, { amountKopecks: 777 });
    const only = await TestBed.inject(ExpenseRepository).add({ amountKopecks: 5, categoryId: target.categoryId, date: '2026-12-10' });
    await service.restore(backup);
    expect((await db.expenses.get(target.id))!.amountKopecks).toBe(777);
    expect(await db.expenses.get(only.id)).toBeDefined();
  });

  it('a write failure halfway leaves every table as it was', async () => {
    const { backup } = await backupOf(fill);
    const service = setup();
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    const before = await dump(db);
    vi.spyOn(db.settings, 'bulkPut').mockRejectedValueOnce(new Error('disk full'));
    await expect(service.restore(backup)).rejects.toThrow();
    expect(await dump(db)).toEqual(before);
  });
});
