import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { CLOCK } from '../../../core/date/clock';
import { until } from '../../../core/db/testing';
import { AppLock, PASSKEY_API } from '../../../core/security/app-lock';
import { ConfirmLockSheet } from './confirm-lock.sheet';
import { SetPinSheet } from './set-pin.sheet';

describe('lock sheets', () => {
  let dismiss: ReturnType<typeof vi.fn>;
  let sheetData: unknown;

  beforeEach(() => {
    localStorage.clear();
    dismiss = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: MatBottomSheetRef, useValue: { dismiss } },
        { provide: MAT_BOTTOM_SHEET_DATA, useFactory: () => sheetData },
        { provide: CLOCK, useValue: () => new Date(Date.UTC(2026, 11, 1)) },
        { provide: PASSKEY_API, useValue: { create: async () => ({ credentialId: 'c', publicKey: 'k', alg: -7 }), unlock: async () => true } },
      ],
    });
  });
  afterEach(() => localStorage.clear());

  function create<T>(component: Type<T>, data: unknown) {
    sheetData = data;
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const press = async (keys: string) => {
      for (const k of keys) el.querySelector<HTMLButtonElement>(`[data-key="${k}"]`)!.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, el, press };
  }

  describe('SetPinSheet', () => {
    it('warns about a forgotten PIN, asks twice and returns the PIN', async () => {
      const { el, press } = create(SetPinSheet, { title: 'Set a PIN', warn: true });
      expect(el.querySelector('[data-testid="set-pin-warning"]')).not.toBeNull();
      expect(el.querySelector('[data-key="."]')).toBeNull();
      await press('2580');
      el.querySelector<HTMLButtonElement>('[data-testid="pin-done"]')!.click();
      await press('');
      expect(el.querySelector('[data-testid="set-pin-step"]')!.textContent).toContain('again');
      await press('2580');
      expect(dismiss).toHaveBeenCalledWith('2580');
    });

    it('says when the PINs differ and starts over', async () => {
      const { el, press } = create(SetPinSheet, { title: 'Set a PIN', warn: true });
      await press('2580');
      el.querySelector<HTMLButtonElement>('[data-testid="pin-done"]')!.click();
      await press('');
      await press('2581');
      expect(el.querySelector('[data-testid="set-pin-error"]')!.textContent).toContain("don't match");
      expect(dismiss).not.toHaveBeenCalled();
    });

    it('needs at least 4 digits before Next', async () => {
      const { el, press } = create(SetPinSheet, { title: 'Set a PIN', warn: false });
      await press('258');
      expect(el.querySelector<HTMLButtonElement>('[data-testid="pin-done"]')!.disabled).toBe(true);
    });
  });

  describe('ConfirmLockSheet', () => {
    it('confirms with the right PIN, and says so for a wrong one', async () => {
      await TestBed.inject(AppLock).enable('2580');
      const { el, press } = create(ConfirmLockSheet, 'Turn off app lock');
      await press('1111');
      await until(
        () => el.querySelector('[data-testid="confirm-error"]')?.textContent ?? '',
        (t) => t.includes('Wrong PIN'),
      );
      await press('2580');
      await until(
        () => dismiss.mock.calls.length,
        (n) => n > 0,
      );
      expect(dismiss).toHaveBeenCalledWith(true);
    });

    it('confirms with Face ID when one was added', async () => {
      const lock = TestBed.inject(AppLock);
      await lock.enable('2580');
      await lock.addPasskey();
      const { el } = create(ConfirmLockSheet, 'Change PIN');
      el.querySelector<HTMLButtonElement>('[data-testid="confirm-face"]')!.click();
      await until(
        () => dismiss.mock.calls.length,
        (n) => n > 0,
      );
      expect(dismiss).toHaveBeenCalledWith(true);
    });
  });
});
