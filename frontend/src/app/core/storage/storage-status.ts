import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';

export interface StorageEnv {
  manager?: Partial<Pick<StorageManager, 'persist' | 'persisted' | 'estimate'>>;
  matchMedia?: (query: string) => { matches: boolean };
  navigatorStandalone?: boolean;
}

export const STORAGE_ENV = new InjectionToken<StorageEnv>('STORAGE_ENV', {
  providedIn: 'root',
  factory: () => {
    const win = inject(DOCUMENT).defaultView;
    const nav = win?.navigator as (Navigator & { standalone?: boolean }) | undefined;
    return {
      manager: nav?.storage,
      matchMedia: win?.matchMedia ? (q: string) => win.matchMedia(q) : undefined,
      navigatorStandalone: nav?.standalone,
    };
  },
});

@Injectable({ providedIn: 'root' })
export class StorageStatus {
  private readonly env = inject(STORAGE_ENV);
  private asked: Promise<boolean> | undefined;
  private readonly _persisted = signal<boolean | undefined>(undefined);

  readonly isStandalone = this.standalone();
  readonly isProtected = computed(() => {
    const persisted = this._persisted();
    return persisted === undefined && !this.isStandalone ? undefined : persisted === true || this.isStandalone;
  });

  ensurePersisted(): Promise<boolean> {
    this.asked ??= this.askOnce();
    return this.asked;
  }

  async persisted(): Promise<boolean> {
    let result = false;
    try {
      result = (await this.env.manager?.persisted?.()) === true;
    } catch {
      result = false;
    }
    this._persisted.set(result);
    return result;
  }

  standalone(): boolean {
    try {
      return this.env.matchMedia?.('(display-mode: standalone)').matches === true || this.env.navigatorStandalone === true;
    } catch {
      return false;
    }
  }

  async estimate(): Promise<number | undefined> {
    try {
      const usage = (await this.env.manager?.estimate?.())?.usage;
      return typeof usage === 'number' ? usage : undefined;
    } catch {
      return undefined;
    }
  }

  private async askOnce(): Promise<boolean> {
    if (await this.persisted()) return true;
    if (!this.env.manager?.persist) return false;
    try {
      const granted = (await this.env.manager.persist()) === true;
      this._persisted.set(granted);
      return granted;
    } catch {
      return false;
    }
  }
}
