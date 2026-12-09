import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { routes } from './app.routes';
import { CategoryRepository } from './core/db/category.repository';
import { StorageStatus } from './core/storage/storage-status';

export async function initApp(): Promise<void> {
  const categories = inject(CategoryRepository);
  void inject(StorageStatus).ensurePersisted();
  try {
    await categories.seedDefaultsIfEmpty();
  } catch (err) {
    // Don't block startup; the entry screen will just show no categories.
    console.error('Could not seed default categories', err);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
    provideAppInitializer(initApp),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
