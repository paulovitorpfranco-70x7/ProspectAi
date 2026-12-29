import { inject } from '@angular/core';
import { type CanMatchFn, Router } from '@angular/router';
import { AUTH_SESSION } from '@application/auth/auth-session';

/** Melhora a navegação; quem protege os dados são as regras do banco. */
export const authGuard: CanMatchFn = async () => {
  const session = inject(AUTH_SESSION);
  const router = inject(Router);

  await session.ready;

  return session.isLoggedIn() || router.createUrlTree(['/login']);
};
