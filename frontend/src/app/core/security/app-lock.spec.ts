import { TestBed } from '@angular/core/testing';
import { CLOCK } from '../date/clock';
import { AppLock, LOCK_STORAGE_KEY, PASSKEY_API, UNLOCKED_FOR_MS } from './app-lock';

describe('AppLock', () => {
  let now: number;
  let passkeyAnswer: boolean;

  function setup() {
    TestBed.configureTestingModule({
      providers: [
        { provide: CLOCK, useValue: () => new Date(now) },
        {
          provide: PASSKEY_API,
          useValue: {
            create: async () => ({ credentialId: 'cred', publicKey: 'key', alg: -7 }),
            unlock: async () => passkeyAnswer,
          },
        },
      ],
    });
    return TestBed.inject(AppLock);
  }

  beforeEach(() => {
    localStorage.clear();
    now = Date.UTC(2026, 11, 1, 10);
    passkeyAnswer = true;
  });
  afterEach(() => localStorage.clear());

  it('is off without stored data, so current users see no lock', () => {
    expect(setup().status()).toBe('off');
  });

  it('turning it on unlocks for 7 days and stores only a hash', async () => {
    const lock = setup();
    await lock.enable('2580');
    expect(lock.status()).toBe('unlocked');
    const raw = localStorage.getItem(LOCK_STORAGE_KEY)!;
    expect(raw).not.toContain('2580');
    expect(JSON.parse(raw).unlockedUntil).toBe(now + UNLOCKED_FOR_MS);
  });

  it('stays unlocked within the week and locks after it, also on a fresh start', async () => {
    const lock = setup();
    await lock.enable('2580');
    now += 6 * 24 * 3600_000;
    lock.refresh();
    expect(lock.status()).toBe('unlocked');
    now += 24 * 3600_000 + 60_000;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(lock.status()).toBe('locked');
    TestBed.resetTestingModule();
    expect(setup().status()).toBe('locked');
  });

  it('the right PIN unlocks for another 7 days; Lock now locks at once', async () => {
    const lock = setup();
    await lock.enable('2580');
    lock.lockNow();
    expect(lock.status()).toBe('locked');
    expect(await lock.checkPin('2580')).toBe('ok');
    expect(lock.status()).toBe('unlocked');
  });

  it('blocks after 5 wrong PINs for 30 s, doubling after each further one, and a restart does not skip it', async () => {
    const lock = setup();
    await lock.enable('2580');
    lock.lockNow();
    for (let i = 0; i < 4; i++) expect(await lock.checkPin('0000')).toBe('wrong');
    expect(await lock.checkPin('0000')).toBe('blocked');
    expect(lock.blockedUntil()).toBe(now + 30_000);
    expect(await lock.checkPin('2580')).toBe('blocked');

    now += 10_000;
    TestBed.resetTestingModule();
    const again = setup();
    expect(again.blockedUntil() - now).toBe(20_000);

    now += 20_001;
    expect(await again.checkPin('1111')).toBe('blocked');
    expect(again.blockedUntil() - now).toBe(60_000);
  });

  it('the wait never exceeds 15 minutes', async () => {
    const lock = setup();
    await lock.enable('2580');
    const raw = JSON.parse(localStorage.getItem(LOCK_STORAGE_KEY)!);
    localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify({ ...raw, failures: 20 }));
    lock.refresh();
    expect(await lock.checkPin('0000')).toBe('blocked');
    expect(lock.blockedUntil() - now).toBe(15 * 60_000);
  });

  it('Face ID unlocks and resets the wrong-PIN count; a failed Face ID changes nothing', async () => {
    const lock = setup();
    await lock.enable('2580');
    await lock.addPasskey();
    expect(lock.hasPasskey()).toBe(true);
    lock.lockNow();
    await lock.checkPin('0000');
    passkeyAnswer = false;
    expect(await lock.checkPasskey()).toBe(false);
    expect(lock.status()).toBe('locked');
    passkeyAnswer = true;
    expect(await lock.checkPasskey()).toBe(true);
    expect(lock.status()).toBe('unlocked');
    expect(JSON.parse(localStorage.getItem(LOCK_STORAGE_KEY)!).failures).toBe(0);
  });

  it('changing the PIN, removing Face ID and turning off', async () => {
    const lock = setup();
    await lock.enable('2580');
    await lock.addPasskey();
    await lock.changePin('123456');
    expect(lock.pinLength()).toBe(6);
    lock.lockNow();
    expect(await lock.checkPin('2580')).toBe('wrong');
    expect(await lock.checkPin('123456')).toBe('ok');
    lock.removePasskey();
    expect(lock.hasPasskey()).toBe(false);
    lock.disable();
    expect(lock.status()).toBe('off');
    expect(localStorage.getItem(LOCK_STORAGE_KEY)).toBeNull();
  });
});
