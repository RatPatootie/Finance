import { BudgetSettings, Category, CATEGORY_NAME_MAX, Expense, Salary } from '../db/models';

export const BACKUP_FORMAT = 'finance-backup';
export const BACKUP_VERSION = 1;

export interface BackupData {
  expenses: Expense[];
  categories: Category[];
  settings: BudgetSettings[];
  salaries: Salary[];
}

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  createdAt: string;
  appVersion: string;
  data: BackupData;
}

export type BackupError = 'not-backup' | 'newer-version' | 'damaged';
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export interface MergePlan {
  added: number;
  updated: number;
  skipped: number;
  writes: BackupData;
}

export const TABLES = ['expenses', 'categories', 'settings', 'salaries'] as const;

export function buildBackup(data: BackupData, now: Date, appVersion = 'web'): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, createdAt: now.toISOString(), appVersion, data };
}

export function parseBackup(text: string): Result<Backup, BackupError> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail('not-backup');
  }
  if (!isObject(raw) || raw['format'] !== BACKUP_FORMAT) return fail('not-backup');
  if (!Number.isInteger(raw['version']) || (raw['version'] as number) < 1) return fail('damaged');
  if ((raw['version'] as number) > BACKUP_VERSION) return fail('newer-version');
  const data = raw['data'];
  if (!isObject(data) || !isIso(raw['createdAt'])) return fail('damaged');
  const lists = {
    expenses: data['expenses'],
    categories: data['categories'],
    settings: data['settings'],
    salaries: data['salaries'] ?? [],
  };
  if (!Object.values(lists).every(Array.isArray)) return fail('damaged');
  const ok =
    (lists.expenses as unknown[]).every(isExpense) &&
    (lists.categories as unknown[]).every(isCategory) &&
    (lists.settings as unknown[]).every(isSettings) &&
    (lists.salaries as unknown[]).every(isSalary);
  if (!ok) return fail('damaged');
  return {
    ok: true,
    value: {
      format: BACKUP_FORMAT,
      version: raw['version'] as number,
      createdAt: raw['createdAt'] as string,
      appVersion: typeof raw['appVersion'] === 'string' ? raw['appVersion'] : '',
      data: lists as unknown as BackupData,
    },
  };
}

export function planMerge(local: BackupData, incoming: BackupData): MergePlan {
  const plan: MergePlan = { added: 0, updated: 0, skipped: 0, writes: { expenses: [], categories: [], settings: [], salaries: [] } };
  for (const table of TABLES) {
    const mine = new Map<string, { updatedAt: string }>(local[table].map((r) => [r.id, r]));
    for (const record of incoming[table]) {
      const current = mine.get(record.id);
      if (!current) plan.added++;
      else if (Date.parse(record.updatedAt) > Date.parse(current.updatedAt)) plan.updated++;
      else {
        plan.skipped++;
        continue;
      }
      (plan.writes[table] as { id: string }[]).push(record);
    }
  }
  return plan;
}

function fail(error: BackupError): Result<Backup, BackupError> {
  return { ok: false, error };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isId(v: unknown): boolean {
  return typeof v === 'string' && v.length > 0;
}

function isIso(v: unknown): boolean {
  return typeof v === 'string' && !Number.isNaN(Date.parse(v));
}

function isDateKey(v: unknown): boolean {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

function isFlag(v: unknown): boolean {
  return v === 0 || v === 1;
}

function isKopecks(v: unknown, min: number): boolean {
  return Number.isSafeInteger(v) && (v as number) >= min;
}

function isExpense(v: unknown): boolean {
  return (
    isObject(v) &&
    isId(v['id']) &&
    isKopecks(v['amountKopecks'], 1) &&
    isId(v['categoryId']) &&
    isDateKey(v['date']) &&
    isIso(v['createdAt']) &&
    isIso(v['updatedAt']) &&
    isFlag(v['isDeleted']) &&
    (v['kind'] === undefined || v['kind'] === 'return')
  );
}

function isCategory(v: unknown): boolean {
  return (
    isObject(v) &&
    isId(v['id']) &&
    typeof v['name'] === 'string' &&
    v['name'].length > 0 &&
    v['name'].length <= CATEGORY_NAME_MAX &&
    Number.isFinite(v['sortOrder']) &&
    isFlag(v['isHidden']) &&
    isIso(v['updatedAt']) &&
    isFlag(v['isDeleted'])
  );
}

function isSettings(v: unknown): boolean {
  return (
    isObject(v) &&
    v['id'] === 'budget' &&
    (v['balanceKopecks'] === null || Number.isSafeInteger(v['balanceKopecks'])) &&
    isKopecks(v['monthlyIncomeKopecks'], 0) &&
    Number.isInteger(v['payday']) &&
    (v['payday'] as number) >= 1 &&
    (v['payday'] as number) <= 31 &&
    isIso(v['updatedAt'])
  );
}

function isSalary(v: unknown): boolean {
  return (
    isObject(v) &&
    isId(v['id']) &&
    isKopecks(v['amountKopecks'], 1) &&
    isDateKey(v['date']) &&
    isDateKey(v['forPayday']) &&
    isIso(v['createdAt']) &&
    isIso(v['updatedAt']) &&
    isFlag(v['isDeleted'])
  );
}
