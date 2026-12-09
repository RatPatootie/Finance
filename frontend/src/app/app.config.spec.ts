import { TestBed } from '@angular/core/testing';
import { initApp } from './app.config';
import { CategoryRepository } from './core/db/category.repository';
import { provideTestDb } from './core/db/testing';
import { STORAGE_ENV } from './core/storage/storage-status';

describe('initApp', () => {
  it('asks for persistent storage once without waiting for the answer', async () => {
    const persist = vi.fn(() => new Promise<boolean>(() => undefined));
    const test = provideTestDb();
    TestBed.configureTestingModule({
      providers: [...test.providers, { provide: STORAGE_ENV, useValue: { manager: { persisted: async () => false, persist } } }],
    });
    await TestBed.runInInjectionContext(initApp);
    await TestBed.runInInjectionContext(initApp);
    await new Promise((r) => setTimeout(r, 10));
    expect(persist).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(CategoryRepository).listed().length).toBeGreaterThan(0);
  });
});
