import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { of, throwError } from 'rxjs';
import { AUTH_SESSION } from '@application/auth/auth-session';
import { PlaceFinderUnavailableError } from '@domain/lead/errors/place-finder-unavailable.error';
import { Sector } from '@domain/lead/value-objects/sector.vo';
import { EDGE_FUNCTIONS_URL } from '../config/environment.config';
import { PlaceFinderHttpService } from './place-finder.http-service';

function makeHttpClientMock(): jest.Mocked<Pick<HttpClient, 'post'>> {
  return {
    post: jest.fn(),
  };
}

function makeService(http: jest.Mocked<Pick<HttpClient, 'post'>>): PlaceFinderHttpService {
  const injector = Injector.create({
    providers: [
      { provide: HttpClient, useValue: http },
      { provide: AUTH_SESSION, useValue: { accessToken: async () => 'token-da-pessoa' } },
    ],
  });

  return runInInjectionContext(injector, () => new PlaceFinderHttpService());
}

describe('PlaceFinderHttpService', () => {
  it('should POST sector and city with the token of who is logged in', async () => {
    const http = makeHttpClientMock();
    http.post.mockReturnValueOnce(of([]));
    const service = makeService(http);

    await service.search({ sector: Sector.create('Clínicas & Consultórios'), city: 'Niterói' });

    expect(http.post).toHaveBeenCalledWith(
      `${EDGE_FUNCTIONS_URL}/places-search`,
      { sector: 'Clínicas & Consultórios', city: 'Niterói' },
      { headers: { Authorization: 'Bearer token-da-pessoa' } },
    );
  });

  it('should map Edge Function response via mapper', async () => {
    const http = makeHttpClientMock();
    http.post.mockReturnValueOnce(
      of([
        {
          googlePlaceId: 'ChIJAcme123',
          name: 'Acme Clinic',
          phone: '(21) 99999-0001',
          rating: null,
          reviewCount: 30,
          address: null,
          bairro: 'Icaraí',
          hasWebsite: false,
          instagramHandle: 'acmeclinic',
          websiteQuality: 'none',
          openingHours: { weekdayDescriptions: ['segunda-feira: 09:00–18:00'] },
          topReviews: [{ rating: 5, text: 'Excelente', authorName: 'Ana' }],
        },
      ]),
    );
    const service = makeService(http);

    const result = await service.search({
      sector: Sector.create('Clínicas & Consultórios'),
      city: 'Niterói',
    });

    expect(result).toEqual([
      {
        googlePlaceId: 'ChIJAcme123',
        name: 'Acme Clinic',
        phone: '(21) 99999-0001',
        email: null,
        rating: null,
        reviewCount: 30,
        address: null,
        bairro: 'Icaraí',
        hasWebsite: false,
        instagramHandle: 'acmeclinic',
        websiteQuality: 'none',
        openingHours: { weekdayDescriptions: ['segunda-feira: 09:00–18:00'] },
        topReviews: [{ rating: 5, text: 'Excelente', authorName: 'Ana' }],
      },
    ]);
  });

  it('should throw PlaceFinderUnavailableError on HTTP error', async () => {
    const http = makeHttpClientMock();
    http.post.mockReturnValueOnce(throwError(() => new Error('500 Internal Server Error')));
    const service = makeService(http);

    await expect(
      service.search({ sector: Sector.create('Clínicas & Consultórios'), city: 'Niterói' }),
    ).rejects.toBeInstanceOf(PlaceFinderUnavailableError);
  });

  it.each([
    [401, 'A busca não funcionou: seu login não foi aceito. Saia e entre de novo (código 401).'],
    [502, 'A busca não funcionou: o Google recusou a consulta (código 502).'],
    [418, 'A busca não funcionou: o servidor respondeu com erro (código 418).'],
  ])('should explain HTTP status %i in plain words', async (status, message) => {
    const http = makeHttpClientMock();
    http.post.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));
    const service = makeService(http);

    await expect(
      service.search({ sector: Sector.create('Clínicas & Consultórios'), city: 'Niterói' }),
    ).rejects.toThrow(message);
  });

  it('should throw PlaceFinderUnavailableError on network error', async () => {
    const http = makeHttpClientMock();
    http.post.mockReturnValueOnce(throwError(() => new TypeError('Failed to fetch')));
    const service = makeService(http);

    await expect(
      service.search({ sector: Sector.create('Clínicas & Consultórios'), city: 'Niterói' }),
    ).rejects.toBeInstanceOf(PlaceFinderUnavailableError);
  });

  it('should return empty array when Edge Function returns empty results', async () => {
    const http = makeHttpClientMock();
    http.post.mockReturnValueOnce(of([]));
    const service = makeService(http);

    const result = await service.search({
      sector: Sector.create('Clínicas & Consultórios'),
      city: 'Niterói',
    });

    expect(result).toEqual([]);
  });
});
