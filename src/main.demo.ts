import 'zone.js';
import { provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withHashLocation } from '@angular/router';
import { appRoutes } from './app/app.routes';
import { USE_CASE_PROVIDERS } from './app/app.use-cases';
import { DemoApp } from './app/demo/demo-app';
import { DEMO_PROVIDERS } from './app/demo/demo-providers';

bootstrapApplication(DemoApp, {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Com o endereço depois de "#", a página abre em qualquer hospedagem de arquivos
    provideRouter(
      appRoutes.filter((route) => route.path !== 'login'),
      withHashLocation(),
    ),
    ...DEMO_PROVIDERS,
    ...USE_CASE_PROVIDERS,
  ],
}).catch((err) => console.error(err));
