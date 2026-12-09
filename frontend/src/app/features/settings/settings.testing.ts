import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter, Router } from '@angular/router';
import { EMPTY, of } from 'rxjs';
import { CLOCK } from '../../core/date/clock';
import { FinanceDb } from '../../core/db/finance-db';
import { BudgetSettings } from '../../core/db/models';
import { SettingsRepository } from '../../core/db/settings.repository';
import { provideTestDb, until } from '../../core/db/testing';
import { STORAGE_ENV, StorageEnv } from '../../core/storage/storage-status';
import { Toast } from '../../core/ui/toast';

export interface SettingsHarness {
  db: FinanceDb;
  open: ReturnType<typeof vi.fn>;
  storage: StorageEnv;
  answer(value: unknown): void;
  setup<T>(component: Type<T>, prepare?: () => Promise<void>): Promise<{
    el: HTMLElement;
    text(id: string): string;
    settle(predicate: () => boolean): Promise<boolean>;
    tap(id: string): void;
    navigate: ReturnType<typeof vi.fn>;
  }>;
  settings(): SettingsRepository;
  waitStored(predicate: (s: BudgetSettings) => boolean): Promise<void>;
}

export function settingsHarness(): SettingsHarness {
  let result: unknown;
  const h = {} as SettingsHarness;
  h.storage = { manager: { persisted: async () => true } };
  h.answer = (value) => (result = value);
  h.settings = () => TestBed.inject(SettingsRepository);
  h.setup = async (component, prepare) => {
    const test = provideTestDb();
    h.db = test.db;
    result = undefined;
    const storage = h.storage;
    h.storage = { manager: { persisted: async () => true } };
    h.open = vi.fn(() => ({ afterDismissed: () => of(result) }));
    TestBed.configureTestingModule({
      providers: [
        ...test.providers,
        provideRouter([]),
        { provide: CLOCK, useValue: () => new Date('2026-11-24T07:00:00Z') },
        { provide: Toast, useValue: { show: vi.fn(() => ({ onAction: () => EMPTY })) } },
        { provide: MatBottomSheet, useValue: { open: h.open } },
        { provide: STORAGE_ENV, useValue: storage },
      ],
    });
    if (prepare) await prepare();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true) as never;
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return {
      el,
      navigate,
      text: (id) => el.querySelector(`[data-testid="${id}"] .value`)?.textContent?.replace(/[  ]/g, ' ').trim() ?? '',
      settle: (predicate) =>
        until(
          () => {
            fixture.detectChanges();
            return predicate();
          },
          (ok) => ok,
        ),
      tap: (id) => el.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!.click(),
    };
  };
  h.waitStored = async (predicate) => {
    for (let i = 0; i < 200; i++) {
      const s = await h.db.settings.get('budget');
      if (s && predicate(s)) return;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error('waitStored(): timed out');
  };
  return h;
}
