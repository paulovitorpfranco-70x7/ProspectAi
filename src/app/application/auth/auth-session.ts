import { InjectionToken, type Signal } from '@angular/core';

export interface AuthSession {
  readonly isLoggedIn: Signal<boolean>;
  /** Termina quando a sessão salva no navegador foi lida. */
  readonly ready: Promise<void>;
  /** Devolve false quando e-mail ou senha não conferem. */
  signIn(email: string, password: string): Promise<boolean>;
  signOut(): Promise<void>;
  accessToken(): Promise<string | null>;
}

export const AUTH_SESSION = new InjectionToken<AuthSession>('AUTH_SESSION');
