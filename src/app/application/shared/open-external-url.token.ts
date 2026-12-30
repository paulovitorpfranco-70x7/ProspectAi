import { InjectionToken } from '@angular/core';

/** Abre um endereço externo em outra aba. A demonstração troca por um aviso na tela. */
export const OPEN_EXTERNAL_URL = new InjectionToken<(url: string) => void>('OPEN_EXTERNAL_URL', {
  providedIn: 'root',
  factory: () => (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
});
