import { DestroyRef, DOCUMENT, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { CLOCK } from '../date/clock';
import { createPasskey, StoredPasskey, unlockWithPasskey } from './passkey';
import { hashPin, PinHash, verifyPin } from './pin';

export const LOCK_STORAGE_KEY = 'finance.lock.v1';
export const UNLOCKED_FOR_MS = 7 * 24 * 60 * 60 * 1000;
export const FREE_TRIES = 5;
const FIRST_BLOCK_MS = 30_000;
const MAX_BLOCK_MS = 15 * 60_000;

export interface LockData {
  pin: PinHash;
  passkey?: StoredPasskey;
  unlockedUntil: number;
  failures: number;
  blockedUntil: number;
}

export type LockStatus = 'off' | 'locked' | 'unlocked';
export type PinResult = 'ok' | 'wrong' | 'blocked';

export interface PasskeyApi {
  create(): Promise<StoredPasskey>;
  unlock(stored: StoredPasskey): Promise<boolean>;
}

export const PASSKEY_API = new InjectionToken<PasskeyApi>('PASSKEY_API', {
  providedIn: 'root',
  factory: () => ({ create: () => createPasskey(), unlock: (stored) => unlockWithPasskey(stored) }),
});

@Injectable({ providedIn: 'root' })
export class AppLock {
  private readonly clock = inject(CLOCK);
  private readonly passkeys = inject(PASSKEY_API);
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;

  private readonly data = signal<LockData | null>(this.read());
  readonly status = signal<LockStatus>('off');
  readonly hasPasskey = signal(false);
  readonly pinLength = signal(4);
  readonly blockedUntil = signal(0);

  constructor() {
    this.refresh();
    const document = inject(DOCUMENT);
    const onVisible = () => {
      if (document.visibilityState === 'visible') this.refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', onVisible));
  }

  refresh(): void {
    const data = this.read();
    this.data.set(data);
    this.hasPasskey.set(!!data?.passkey);
    this.pinLength.set(data?.pin.length ?? 4);
    this.blockedUntil.set(data?.blockedUntil ?? 0);
    if (!data) this.status.set('off');
    else this.status.set(data.unlockedUntil > this.now() ? 'unlocked' : 'locked');
  }

  async enable(pin: string): Promise<void> {
    const hash = await hashPin(pin);
    this.write({ pin: hash, unlockedUntil: this.now() + UNLOCKED_FOR_MS, failures: 0, blockedUntil: 0 });
  }

  async changePin(pin: string): Promise<void> {
    const data = this.require();
    this.write({ ...data, pin: await hashPin(pin) });
  }

  async addPasskey(): Promise<void> {
    const data = this.require();
    const passkey = await this.passkeys.create();
    this.write({ ...data, passkey });
  }

  removePasskey(): void {
    const { passkey: _removed, ...rest } = this.require();
    this.write(rest);
  }

  disable(): void {
    try {
      this.storage?.removeItem(LOCK_STORAGE_KEY);
    } catch {
      // Storage can be unavailable in private mode; the lock is then off anyway.
    }
    this.refresh();
  }

  lockNow(): void {
    const data = this.data();
    if (data) this.write({ ...data, unlockedUntil: 0 });
  }

  async checkPin(pin: string): Promise<PinResult> {
    const data = this.require();
    if (data.blockedUntil > this.now()) return 'blocked';
    if (await verifyPin(pin, data.pin)) {
      this.succeed();
      return 'ok';
    }
    const failures = data.failures + 1;
    const blockedUntil =
      failures >= FREE_TRIES ? this.now() + Math.min(MAX_BLOCK_MS, FIRST_BLOCK_MS * 2 ** (failures - FREE_TRIES)) : 0;
    this.write({ ...this.require(), failures, blockedUntil });
    return blockedUntil ? 'blocked' : 'wrong';
  }

  async checkPasskey(): Promise<boolean> {
    const data = this.require();
    if (!data.passkey) return false;
    let ok = false;
    try {
      ok = await this.passkeys.unlock(data.passkey);
    } catch {
      ok = false;
    }
    if (ok) this.succeed();
    return ok;
  }

  private succeed(): void {
    this.write({ ...this.require(), failures: 0, blockedUntil: 0, unlockedUntil: this.now() + UNLOCKED_FOR_MS });
  }

  private now(): number {
    return this.clock().getTime();
  }

  private require(): LockData {
    const data = this.read();
    if (!data) throw new Error('App lock is off');
    return data;
  }

  private read(): LockData | null {
    try {
      const raw = this.storage?.getItem(LOCK_STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw) as LockData;
      return data?.pin?.hash ? data : null;
    } catch {
      return null;
    }
  }

  private write(data: LockData): void {
    try {
      this.storage?.setItem(LOCK_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Without storage the lock can't be kept; refresh() then reports it as off.
    }
    this.refresh();
  }
}
