import { inject, type Provider } from '@angular/core';
import { AUTH_SESSION } from '@application/auth/auth-session';
import {
  CONTACT_DISPATCHER,
  LEAD_REPOSITORY,
  MESSAGE_TEMPLATE,
  PLACE_FINDER,
} from '@application/lead';
import { OUTREACH_REPOSITORY } from '@application/outreach/outreach-repository.token';
import { OPEN_EXTERNAL_URL } from '@application/shared/open-external-url.token';
import { MessageTemplateInMemoryService } from '../infrastructure/templates/message-template.in-memory-service';
import { DemoContactDispatcher, WHATSAPP_NOTICE } from './demo-contact-dispatcher';
import { DemoNotice } from './demo-notice';
import { DemoPlaceFinder } from './demo-place-finder';
import { DemoRepository } from './demo-repository';
import { DemoSession } from './demo-session';

/** As mesmas portas do sistema real, sem Supabase, Google, WhatsApp nem e-mail. */
export const DEMO_PROVIDERS: Provider[] = [
  DemoRepository,
  { provide: AUTH_SESSION, useClass: DemoSession },
  { provide: LEAD_REPOSITORY, useExisting: DemoRepository },
  { provide: OUTREACH_REPOSITORY, useExisting: DemoRepository },
  { provide: PLACE_FINDER, useClass: DemoPlaceFinder },
  { provide: CONTACT_DISPATCHER, useClass: DemoContactDispatcher },
  { provide: MESSAGE_TEMPLATE, useClass: MessageTemplateInMemoryService },
  {
    provide: OPEN_EXTERNAL_URL,
    useFactory: () => {
      const notice = inject(DemoNotice);
      return () => notice.show(WHATSAPP_NOTICE);
    },
  },
];
