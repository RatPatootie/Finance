import { TestBed } from '@angular/core/testing';
import { STORAGE_ENV, StorageEnv, StorageStatus } from './storage-status';

describe('StorageStatus', () => {
  function make(env: StorageEnv) {
    TestBed.configureTestingModule({ providers: [{ provide: STORAGE_ENV, useValue: env }] });
    return TestBed.inject(StorageStatus);
  }

  it('asks once when the storage is not persistent', async () => {
    const persist = vi.fn(async () => true);
    const status = make({ manager: { persisted: async () => false, persist } });
    expect(await status.ensurePersisted()).toBe(true);
    expect(await status.ensurePersisted()).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(status.isProtected()).toBe(true);
  });

  it('does not ask when already persistent', async () => {
    const persist = vi.fn(async () => true);
    const status = make({ manager: { persisted: async () => true, persist } });
    expect(await status.ensurePersisted()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('takes a refusal quietly', async () => {
    const status = make({ manager: { persisted: async () => false, persist: async () => false } });
    expect(await status.ensurePersisted()).toBe(false);
    expect(status.isProtected()).toBe(false);
  });

  it('takes a throwing browser quietly', async () => {
    const status = make({
      manager: {
        persisted: () => Promise.reject(new Error('no')),
        persist: () => Promise.reject(new Error('no')),
        estimate: () => Promise.reject(new Error('no')),
      },
      matchMedia: () => {
        throw new Error('no');
      },
    });
    expect(await status.ensurePersisted()).toBe(false);
    expect(await status.estimate()).toBeUndefined();
    expect(status.standalone()).toBe(false);
  });

  it('never throws without the storage API', async () => {
    const status = make({});
    expect(await status.ensurePersisted()).toBe(false);
    expect(await status.persisted()).toBe(false);
    expect(await status.estimate()).toBeUndefined();
    expect(status.standalone()).toBe(false);
  });

  it('counts a Home Screen app as protected even when not persistent', async () => {
    const status = make({ manager: { persisted: async () => false }, matchMedia: () => ({ matches: true }) });
    expect(status.isProtected()).toBe(true);
    await status.persisted();
    expect(status.isProtected()).toBe(true);
  });

  it('knows iOS standalone from navigator.standalone', () => {
    expect(make({ navigatorStandalone: true }).standalone()).toBe(true);
  });

  it('reads the usage estimate', async () => {
    const status = make({ manager: { estimate: async () => ({ usage: 1_200_000, quota: 1e9 }) } });
    expect(await status.estimate()).toBe(1_200_000);
  });
});
