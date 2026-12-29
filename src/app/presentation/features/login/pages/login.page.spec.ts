import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AUTH_SESSION } from '@application/auth/auth-session';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  const signIn = jest.fn();
  const navigateByUrl = jest.fn().mockResolvedValue(true);
  let fixture: ComponentFixture<LoginPage>;

  beforeEach(async () => {
    jest.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        { provide: AUTH_SESSION, useValue: { signIn } },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    fixture.componentInstance.email.set(' pessoa@exemplo.com ');
    fixture.componentInstance.password.set('segredo');
  });

  it('should open the app after a valid login', async () => {
    signIn.mockResolvedValueOnce(true);

    await fixture.componentInstance.submit();

    expect(signIn).toHaveBeenCalledWith('pessoa@exemplo.com', 'segredo');
    expect(navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('should explain wrong credentials without leaving the page', async () => {
    signIn.mockResolvedValueOnce(false);

    await fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'não conferem',
    );
  });

  it('should recover from a network failure', async () => {
    signIn.mockRejectedValueOnce(new Error('offline'));

    await fixture.componentInstance.submit();

    expect(fixture.componentInstance.error()).toContain('Tente novamente');
    expect(fixture.componentInstance.loading()).toBe(false);
  });
});
