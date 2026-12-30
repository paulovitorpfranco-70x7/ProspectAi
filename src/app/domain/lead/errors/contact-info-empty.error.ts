import { DomainError } from '@domain/shared';

export class ContactInfoEmptyError extends DomainError {
  readonly code = 'CONTACT_INFO_EMPTY';

  constructor() {
    super('Falta um telefone ou e-mail para contato.');
  }
}
