import { inject, type Provider } from '@angular/core';
import {
  CONTACT_DISPATCHER,
  CreateLeadUseCase,
  DeleteLeadUseCase,
  LEAD_REPOSITORY,
  MESSAGE_TEMPLATE,
  PLACE_FINDER,
  SearchLeadsUseCase,
  SendEmailUseCase,
  SendWhatsAppUseCase,
  UpdateLeadStatusUseCase,
} from '@application/lead';

/** Casos de uso ligados às portas. O site e a demonstração usam os mesmos. */
export const USE_CASE_PROVIDERS: Provider[] = [
  {
    provide: SearchLeadsUseCase,
    useFactory: () => new SearchLeadsUseCase(inject(LEAD_REPOSITORY), inject(PLACE_FINDER)),
  },
  {
    provide: CreateLeadUseCase,
    useFactory: () => new CreateLeadUseCase(inject(LEAD_REPOSITORY)),
  },
  {
    provide: UpdateLeadStatusUseCase,
    useFactory: () => new UpdateLeadStatusUseCase(inject(LEAD_REPOSITORY)),
  },
  {
    provide: DeleteLeadUseCase,
    useFactory: () => new DeleteLeadUseCase(inject(LEAD_REPOSITORY)),
  },
  {
    provide: SendWhatsAppUseCase,
    useFactory: () =>
      new SendWhatsAppUseCase(
        inject(LEAD_REPOSITORY),
        inject(CONTACT_DISPATCHER),
        inject(MESSAGE_TEMPLATE),
      ),
  },
  {
    provide: SendEmailUseCase,
    useFactory: () =>
      new SendEmailUseCase(
        inject(LEAD_REPOSITORY),
        inject(CONTACT_DISPATCHER),
        inject(MESSAGE_TEMPLATE),
      ),
  },
];
