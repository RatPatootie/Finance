import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { CLOCK } from './core/date/clock';
import { until } from './core/db/testing';
import { AppLock, PASSKEY_API } from './core/security/app-lock';

describe('App', () => {
  let now: number;
  let passkeyAnswer: boolean;

  beforeEach(() => {
    localStorage.clear();
    now = Date.UTC(2026, 11, 1, 10);
    passkeyAnswer = true;
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: CLOCK, useValue: () => new Date(now) },
        {
          provide: PASSKEY_API,
          useValue: { create: async () => ({ credentialId: 'c', publicKey: 'k', alg: -7 }), unlock: async () => passkeyAnswer },
        },
      ],
    });
  });
  afterEach(() => localStorage.clear());

  function render() {
    const fixture = TestBed.createComponent(App);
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
    return { fixture, el, settle };
  }

  async function lockedWithPin(pin = '2580') {
    const lock = TestBed.inject(AppLock);
    await lock.enable(pin);
    lock.lockNow();
    return lock;
  }

  it('without a lock it shows the app', () => {
    const { el } = render();
    expect(el.querySelector('router-outlet')).not.toBeNull();
    expect(el.querySelector('app-lock-screen')).toBeNull();
  });

  it('while locked only the lock screen is rendered', async () => {
    await lockedWithPin();
    const { el } = render();
    expect(el.querySelector('app-lock-screen')).not.toBeNull();
    expect(el.querySelector('router-outlet')).toBeNull();
  });

  it('the right PIN unlocks; a wrong one says so', async () => {
    await lockedWithPin();
    const { el, settle } = render();
    const press = (keys: string) => {
      for (const k of keys) el.querySelector<HTMLButtonElement>(`app-lock-screen [data-key="${k}"]`)!.click();
    };
    press('1111');
    await settle(() => el.querySelector('[data-testid="lock-hint"]')!.textContent!.includes('Wrong PIN'));
    press('2580');
    await settle(() => !!el.querySelector('router-outlet'));
  });

  it('Face ID unlocks', async () => {
    const lock = await lockedWithPin();
    await lock.addPasskey();
    lock.lockNow();
    passkeyAnswer = false;
    const { el, settle } = render();
    await settle(() => el.querySelector<HTMLButtonElement>('[data-testid="unlock-face"]')?.disabled === false);
    passkeyAnswer = true;
    el.querySelector<HTMLButtonElement>('[data-testid="unlock-face"]')!.click();
    await settle(() => !!el.querySelector('router-outlet'));
  });

  it('after 5 wrong PINs the keypad is blocked with a countdown', async () => {
    const lock = await lockedWithPin();
    for (let i = 0; i < 4; i++) await lock.checkPin('0000');
    const { el, settle } = render();
    for (const k of '0000') el.querySelector<HTMLButtonElement>(`app-lock-screen [data-key="${k}"]`)!.click();
    await settle(() => /Try again in 30 s/.test(el.querySelector('[data-testid="lock-hint"]')!.textContent!));
    expect(el.querySelector('app-lock-screen app-keypad')!.classList.contains('disabled')).toBe(true);
  });
});
