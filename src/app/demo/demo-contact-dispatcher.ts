import { inject, Injectable } from '@angular/core';
import type {
  ContactDispatcherService,
  DispatchResult,
} from '@domain/lead/services/contact-dispatcher.service';
import { DemoNotice } from './demo-notice';

export const WHATSAPP_NOTICE =
  'No sistema real, o WhatsApp abriria agora com a mensagem pronta. Aqui nada é enviado.';
export const EMAIL_NOTICE =
  'No sistema real, o seu e-mail abriria agora com a mensagem pronta. Aqui nada é enviado.';

/** Registra o contato como o sistema real, mas não abre WhatsApp nem e-mail. */
@Injectable()
export class DemoContactDispatcher implements ContactDispatcherService {
  private readonly notice = inject(DemoNotice);

  dispatchWhatsApp(): DispatchResult {
    this.notice.show(WHATSAPP_NOTICE);
    return { url: '' };
  }

  dispatchEmail(): DispatchResult {
    this.notice.show(EMAIL_NOTICE);
    return { url: '' };
  }
}
