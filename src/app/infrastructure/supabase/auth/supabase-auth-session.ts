import { inject, Injectable, signal } from '@angular/core';
import type { AuthSession } from '@application/auth/auth-session';
import { SupabaseClientService } from '../client/supabase.client';

@Injectable()
export class SupabaseAuthSession implements AuthSession {
  private readonly auth = inject(SupabaseClientService).client.auth;
  private readonly loggedIn = signal(false);

  readonly isLoggedIn = this.loggedIn.asReadonly();
  readonly ready: Promise<void>;

  constructor() {
    this.auth.onAuthStateChange((_event, session) => this.loggedIn.set(session !== null));
    this.ready = this.auth
      .getSession()
      .then(({ data }) => this.loggedIn.set(data.session !== null));
  }

  async signIn(email: string, password: string): Promise<boolean> {
    const { data, error } = await this.auth.signInWithPassword({ email, password });

    if (error !== null) {
      if (error.code === 'invalid_credentials') {
        return false;
      }

      throw error;
    }

    this.loggedIn.set(data.session !== null);
    return true;
  }

  async signOut(): Promise<void> {
    // "local" encerra a sessão deste navegador mesmo se a rede falhar
    await this.auth.signOut({ scope: 'local' });
    this.loggedIn.set(false);
  }

  async accessToken(): Promise<string | null> {
    const { data } = await this.auth.getSession();
    return data.session?.access_token ?? null;
  }
}
