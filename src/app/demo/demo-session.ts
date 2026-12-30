import { Injectable, signal } from '@angular/core';
import type { AuthSession } from '@application/auth/auth-session';

/** A demonstração não tem conta: a visita já entra logada e não há token. */
@Injectable()
export class DemoSession implements AuthSession {
  readonly isLoggedIn = signal(true).asReadonly();
  readonly ready = Promise.resolve();

  signIn(): Promise<boolean> {
    return Promise.resolve(true);
  }

  signOut(): Promise<void> {
    return Promise.resolve();
  }

  accessToken(): Promise<string | null> {
    return Promise.resolve(null);
  }
}
