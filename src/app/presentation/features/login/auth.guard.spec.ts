import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AUTH_SESSION } from '@application/auth/auth-session';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  function run(loggedIn: boolean): unknown {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AUTH_SESSION,
          useValue: { isLoggedIn: signal(loggedIn), ready: Promise.resolve() },
        },
        { provide: Router, useValue: { createUrlTree: (path: string[]) => path[0] } },
      ],
    });

    return TestBed.runInInjectionContext(() => authGuard({}, [], {} as never));
  }

  it('should let a logged in person through', async () => {
    await expect(run(true)).resolves.toBe(true);
  });

  it('should send everyone else to the login page', async () => {
    await expect(run(false)).resolves.toBe('/login');
  });
});
