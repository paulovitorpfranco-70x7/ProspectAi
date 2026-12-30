import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AUTH_SESSION } from '@application/auth/auth-session';
import { PlaceFinderUnavailableError } from '@domain/lead/errors/place-finder-unavailable.error';
import type {
  PlaceFinderQuery,
  PlaceFinderResult,
  PlaceFinderService,
} from '@domain/lead/services/place-finder.service';
import { EDGE_FUNCTIONS_URL } from '../config/environment.config';
import { PlaceFinderMapper } from './place-finder.mapper';
import type { PlaceFinderResponseDto } from './place-finder.response.dto';

const REASON_BY_STATUS: Readonly<Record<number, string>> = {
  0: 'não houve resposta do servidor. Confira sua conexão',
  400: 'o setor ou a cidade não foi aceito',
  401: 'seu login não foi aceito. Saia e entre de novo',
  404: 'a função de busca não está publicada',
  500: 'a função de busca falhou. Confira se a chave do Google está configurada',
  502: 'o Google recusou a consulta',
};

@Injectable({ providedIn: 'root' })
export class PlaceFinderHttpService implements PlaceFinderService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(AUTH_SESSION);

  async search(query: PlaceFinderQuery): Promise<readonly PlaceFinderResult[]> {
    try {
      const token = await this.session.accessToken();
      const response = await firstValueFrom(
        this.http.post<readonly PlaceFinderResponseDto[]>(
          `${EDGE_FUNCTIONS_URL}/places-search`,
          { sector: query.sector.getValue(), city: query.city },
          { headers: { Authorization: `Bearer ${token ?? ''}` } },
        ),
      );

      return PlaceFinderMapper.toResults(response);
    } catch (error) {
      throw new PlaceFinderUnavailableError(this.describeError(error));
    }
  }

  private describeError(error: unknown): string {
    // HttpErrorResponse não herda de Error: sem este caso, a tela mostraria "[object Object]"
    if (error instanceof HttpErrorResponse) {
      const reason = REASON_BY_STATUS[error.status] ?? 'o servidor respondeu com erro';
      return `${reason} (código ${error.status})`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return String(error);
  }
}
