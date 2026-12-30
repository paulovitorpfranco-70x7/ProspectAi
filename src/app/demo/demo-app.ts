import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../presentation/layout/header/header.component';
import { NavComponent } from '../presentation/layout/nav/nav.component';
import { DemoNotice } from './demo-notice';

const INSTAGRAM_NOTICE =
  'No sistema real, o Instagram da empresa abriria agora. Aqui o perfil é inventado.';

@Component({
  selector: 'app-root',
  imports: [HeaderComponent, NavComponent, RouterOutlet],
  templateUrl: './demo-app.html',
  styleUrl: './demo-app.scss',
  host: { '(document:click)': 'blockInstagram($event)' },
})
export class DemoApp {
  protected readonly notice = inject(DemoNotice);

  constructor() {
    // O aviso fala da tela em que apareceu; ao trocar de tela, ele some
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe(() => this.notice.close());
  }

  protected restart(): void {
    location.reload();
  }

  protected blockInstagram(event: Event): void {
    const link = event.target instanceof Element ? event.target.closest('a') : null;

    if (link?.hostname === 'instagram.com') {
      event.preventDefault();
      this.notice.show(INSTAGRAM_NOTICE);
    }
  }
}
