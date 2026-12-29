import { Injector, runInInjectionContext } from '@angular/core';
import { SupabaseClientService } from '../client/supabase.client';
import { SupabaseAuthSession } from './supabase-auth-session';

const SESSION = { access_token: 'token-da-pessoa' };

function makeSession(auth: Record<string, unknown>): SupabaseAuthSession {
  const client = {
    auth: {
      onAuthStateChange: jest.fn(),
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      ...auth,
    },
  };
  const injector = Injector.create({
    providers: [{ provide: SupabaseClientService, useValue: { client } }],
  });

  return runInInjectionContext(injector, () => new SupabaseAuthSession());
}

describe('SupabaseAuthSession', () => {
  it('should restore the saved session before becoming ready', async () => {
    const session = makeSession({
      getSession: jest.fn().mockResolvedValue({ data: { session: SESSION } }),
    });

    await session.ready;

    expect(session.isLoggedIn()).toBe(true);
    await expect(session.accessToken()).resolves.toBe('token-da-pessoa');
  });

  it('should return false for wrong credentials and stay logged out', async () => {
    const session = makeSession({
      signInWithPassword: jest
        .fn()
        .mockResolvedValue({ data: { session: null }, error: { code: 'invalid_credentials' } }),
    });

    await expect(session.signIn('a@b.co', 'errada')).resolves.toBe(false);
    expect(session.isLoggedIn()).toBe(false);
  });

  it('should throw on any other failure', async () => {
    const session = makeSession({
      signInWithPassword: jest
        .fn()
        .mockResolvedValue({ data: { session: null }, error: { code: 'unexpected_failure' } }),
    });

    await expect(session.signIn('a@b.co', 'certa')).rejects.toMatchObject({
      code: 'unexpected_failure',
    });
  });

  it('should log in and out', async () => {
    const session = makeSession({
      signInWithPassword: jest.fn().mockResolvedValue({ data: { session: SESSION }, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null }),
    });

    await expect(session.signIn('a@b.co', 'certa')).resolves.toBe(true);
    expect(session.isLoggedIn()).toBe(true);

    await session.signOut();
    expect(session.isLoggedIn()).toBe(false);
  });
});
