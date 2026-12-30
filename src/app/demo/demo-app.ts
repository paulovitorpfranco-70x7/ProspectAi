import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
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
