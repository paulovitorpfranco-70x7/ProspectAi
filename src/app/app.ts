import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AUTH_SESSION } from '@application/auth/auth-session';
import { HeaderComponent } from './presentation/layout/header/header.component';
import { NavComponent } from './presentation/layout/nav/nav.component';

@Component({
  selector: 'app-root',
  imports: [HeaderComponent, NavComponent, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  protected readonly session = inject(AUTH_SESSION);

  protected async signOut(): Promise<void> {
    await this.session.signOut();
    await this.router.navigateByUrl('/login');
  }
}
