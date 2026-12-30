import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { makeInfrastructureProviders } from '@infrastructure/index';
import { appRoutes } from './app.routes';
import { USE_CASE_PROVIDERS } from './app.use-cases';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    provideHttpClient(),
    makeInfrastructureProviders(),
    ...USE_CASE_PROVIDERS,
  ],
};
