import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AUTH_SESSION } from '@application/auth/auth-session';
import { ButtonComponent } from '@presentation/shared/components/button/button.component';
import { InputComponent } from '@presentation/shared/components/input/input.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ButtonComponent, InputComponent],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly session = inject(AUTH_SESSION);
  private readonly router = inject(Router);

  readonly email = signal('');
  readonly password = signal('');
  readonly loading = signal(false);
  readonly error = signal('');

  async submit(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set('');

    try {
      if (await this.session.signIn(this.email().trim(), this.password())) {
        await this.router.navigateByUrl('/');
      } else {
        this.error.set('E-mail ou senha não conferem.');
      }
    } catch {
      this.error.set('Não foi possível entrar agora. Tente novamente.');
    } finally {
      this.loading.set(false);
    }
  }
}
