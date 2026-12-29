import { Routes } from '@angular/router';
import { authGuard } from './presentation/features/login/auth.guard';

export const appRoutes: Routes = [
  {
    path: 'login',
    loadChildren: () =>
      import('./presentation/features/login/login.routes').then((m) => m.LOGIN_ROUTES),
  },
  {
    path: '',
    canMatch: [authGuard],
    loadChildren: () =>
      import('./presentation/features/search/search.routes').then((m) => m.SEARCH_ROUTES),
  },
  {
    path: 'fila',
    canMatch: [authGuard],
    loadChildren: () =>
      import('./presentation/features/fila/fila.routes').then((m) => m.FILA_ROUTES),
  },
  {
    path: 'pipeline',
    canMatch: [authGuard],
    loadChildren: () =>
      import('./presentation/features/pipeline/pipeline.routes').then((m) => m.PIPELINE_ROUTES),
  },
  {
    path: 'add',
    canMatch: [authGuard],
    loadChildren: () =>
      import('./presentation/features/add-lead/add-lead.routes').then((m) => m.ADD_LEAD_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
