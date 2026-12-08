import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { CLOCK } from '../../../core/date/clock';
import { provideTestDb, until } from '../../../core/db/testing';
import { AppLock, LOCK_STORAGE_KEY, PASSKEY_API } from '../../../core/security/app-lock';
import { Toast } from '../../../core/ui/toast';
import { ConfirmLockSheet } from '../lock/confirm-lock.sheet';
import { SetPinSheet } from '../lock/set-pin.sheet';
import { SecuritySettingsPage } from './security-settings.page';

describe('SecuritySettingsPage', () => {
  let answers: unknown[];
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    answers = [];
    open = vi.fn(() => ({ afterDismissed: () => of(answers.shift()) }));
    TestBed.configureTestingModule({
      providers: [
        ...provideTestDb().providers,
        provideRouter([]),
        { provide: CLOCK, useValue: () => new Date('2026-12-01T07:00:00Z') },
        { provide: Toast, useValue: { show: vi.fn() } },
        { provide: MatBottomSheet, useValue: { open } },
        { provide: PASSKEY_API, useValue: { create: async () => ({ credentialId: 'c', publicKey: 'k', alg: -7 }), unlock: async () => true } },
      ],
    });
  });
  afterEach(() => localStorage.clear());

  function render() {
    const fixture = TestBed.createComponent(SecuritySettingsPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const settle = (predicate: () => boolean) =>
      until(
        () => {
          fixture.detectChanges();
          return predicate();
        },
        (ok) => ok,
      );
    const tap = (id: string) => el.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!.click();
    const value = (id: string) => el.querySelector(`[data-testid="${id}"] .value`)?.textContent?.trim();
    return { el, settle, tap, value };
  }

  it('is off by default and shows no other lock rows', () => {
    const { el, value } = render();
    expect(value('row-lock')).toBe('Off');
    expect(el.querySelector('[data-testid="row-change-pin"]')).toBeNull();
    expect(localStorage.getItem(LOCK_STORAGE_KEY)).toBeNull();
  });

  it('turning it on asks for a PIN with the warning and stores only a hash', async () => {
    const { el, settle, tap, value } = render();
    answers.push('2580');
    tap('row-lock');
    expect(open).toHaveBeenCalledWith(SetPinSheet, expect.objectContaining({ data: { title: 'Set a PIN', warn: true } }));
    await settle(() => value('row-lock') === 'On');
    expect(el.querySelector('[data-testid="row-change-pin"]')).not.toBeNull();
    expect(localStorage.getItem(LOCK_STORAGE_KEY)).not.toContain('2580');
  });

  it('cancelling the PIN leaves it off', async () => {
    const { tap, value } = render();
    answers.push(undefined);
    tap('row-lock');
    await new Promise((r) => setTimeout(r, 20));
    expect(value('row-lock')).toBe('Off');
  });

  it('turning it off needs confirmation', async () => {
    await TestBed.inject(AppLock).enable('2580');
    const { settle, tap, value } = render();
    answers.push(undefined);
    tap('row-lock');
    await new Promise((r) => setTimeout(r, 20));
    expect(value('row-lock')).toBe('On');
    answers.push(true);
    tap('row-lock');
    expect(open).toHaveBeenLastCalledWith(ConfirmLockSheet, expect.objectContaining({ data: 'Turn off app lock' }));
    await settle(() => value('row-lock') === 'Off');
  });

  it('changing the PIN confirms first, then asks for the new one', async () => {
    const lock = TestBed.inject(AppLock);
    await lock.enable('2580');
    const { tap } = render();
    answers.push(true, '13579');
    tap('row-change-pin');
    await until(
      () => lock.pinLength(),
      (n) => n === 5,
    );
    expect(open.mock.calls.map((c) => c[0])).toEqual([ConfirmLockSheet, SetPinSheet]);
    expect(await lock.checkPin('13579')).toBe('ok');
  });

  it('adds and removes Face ID after confirmation', async () => {
    vi.stubGlobal('PublicKeyCredential', { isUserVerifyingPlatformAuthenticatorAvailable: async () => true });
    if (!navigator.credentials) Object.defineProperty(navigator, 'credentials', { value: {}, configurable: true });
    const lock = TestBed.inject(AppLock);
    await lock.enable('2580');
    const { settle, tap, value } = render();
    await settle(() => value('row-face-id') === 'Add');
    vi.unstubAllGlobals();
    answers.push(true);
    tap('row-face-id');
    await settle(() => value('row-face-id') === 'On');
    answers.push(true);
    tap('row-face-id');
    await settle(() => value('row-face-id') === 'Add');
    expect(lock.hasPasskey()).toBe(false);
  });

  it('lock now locks the app', async () => {
    const lock = TestBed.inject(AppLock);
    await lock.enable('2580');
    const { tap } = render();
    tap('row-lock-now');
    expect(lock.status()).toBe('locked');
  });

  it("back returns to Settings", () => {
    const navigate = vi.spyOn(TestBed.inject(Router), "navigateByUrl").mockResolvedValue(true);
    const { tap } = render();
    tap("back");
    expect(navigate).toHaveBeenCalledWith("/settings");
  });
});
