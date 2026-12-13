import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { ProgressStore } from './core/progress/progress.store';
import { AppTitleStrategy } from './core/routing/app-title-strategy';
import { LearningStore } from './learning/learning.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    // Load local progress before the first navigation so route guards see the real state.
    provideAppInitializer(() => {
      const stores = [inject(ProgressStore), inject(LearningStore)];
      return Promise.all(stores.map((store) => store.load())).then(() => undefined);
    }),
  ],
};
