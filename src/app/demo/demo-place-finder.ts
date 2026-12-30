import { Injectable } from '@angular/core';
import type {
  PlaceFinderQuery,
  PlaceFinderResult,
  PlaceFinderService,
} from '@domain/lead/services/place-finder.service';
import type { SectorValue } from '@domain/lead/value-objects/sector.vo';
import { inventedHandle, INVENTED_NAMES, inventedPhone, numberFrom } from './invented-data';

const RESPONSE_DELAY_MS = 500;

const BUSINESS_TYPE: Readonly<Record<SectorValue, string>> = {
  'Clínicas & Consultórios': 'Clínica',
  'Clínicas de Estética': 'Estética',
  'Clínicas Veterinárias & Pet': 'Pet',
  'Psicólogos & Terapeutas': 'Consultório',
  'Fisioterapia & Pilates': 'Pilates',
  Odontologia: 'Odonto',
  'Salões & Barbearias': 'Barbearia',
  'Salões Femininos': 'Salão',
  'Nail Designers': 'Unhas',
  'Estúdios de Tatuagem': 'Tattoo',
  Restaurantes: 'Restaurante',
  'Lanchonetes & Hamburguerias': 'Lanches',
  'Padarias & Confeitarias': 'Padaria',
  'Marmitarias & Delivery': 'Marmitas',
  'Oficinas Mecânicas': 'Oficina',
  'Academias & Estúdios': 'Academia',
  'Fotógrafos & Estúdios': 'Fotografia',
  'Serviços Domésticos': 'Casa e Limpeza',
  Advocacia: 'Advocacia',
  Contabilidade: 'Contábil',
  'Escolas & Cursos': 'Curso',
  'Igrejas & Ministérios': 'Comunidade',
};

interface PlaceProfile {
  readonly websiteQuality: PlaceFinderResult['websiteQuality'];
  readonly hasInstagram: boolean;
  readonly rating: number | null;
  readonly reviewCount: number | null;
  /** Posição da empresa que usa este telefone; null deixa a empresa sem contato. */
  readonly phoneOf: number | null;
}

/** Uma empresa para cada caminho da busca: aceita, com site, repetida e sem contato. */
const PROFILES: readonly PlaceProfile[] = [
  { websiteQuality: 'none', hasInstagram: true, rating: 4.9, reviewCount: 187, phoneOf: 0 },
  { websiteQuality: 'weak', hasInstagram: true, rating: 4.6, reviewCount: 41, phoneOf: 1 },
  { websiteQuality: 'none', hasInstagram: false, rating: 4.7, reviewCount: 64, phoneOf: 2 },
  { websiteQuality: 'proper', hasInstagram: false, rating: 4.8, reviewCount: 203, phoneOf: 3 },
  { websiteQuality: 'none', hasInstagram: false, rating: 4.2, reviewCount: 12, phoneOf: 4 },
  { websiteQuality: 'none', hasInstagram: false, rating: 4.5, reviewCount: 30, phoneOf: 0 },
  { websiteQuality: 'none', hasInstagram: false, rating: null, reviewCount: null, phoneOf: 6 },
  { websiteQuality: 'none', hasInstagram: false, rating: 4.4, reviewCount: 18, phoneOf: null },
];

/** Inventa sempre as mesmas empresas para o mesmo setor e a mesma cidade. */
@Injectable()
export class DemoPlaceFinder implements PlaceFinderService {
  async search(query: PlaceFinderQuery): Promise<readonly PlaceFinderResult[]> {
    await new Promise((resolve) => setTimeout(resolve, RESPONSE_DELAY_MS));

    const sector = query.sector.getValue();
    const seed = `${sector}|${query.city.trim().toLowerCase()}`;
    const firstName = numberFrom(seed) % INVENTED_NAMES.length;

    return PROFILES.map((profile, index) => {
      const invented = INVENTED_NAMES[(firstName + index) % INVENTED_NAMES.length] ?? '';
      const name = `${BUSINESS_TYPE[sector]} ${invented}`;

      return {
        googlePlaceId: `demo-${numberFrom(seed)}-${index}`,
        name,
        phone: profile.phoneOf === null ? null : inventedPhone(`${seed}|${profile.phoneOf}`),
        email: null,
        rating: profile.rating,
        reviewCount: profile.reviewCount,
        address: `Rua Inventada, ${100 + index}`,
        bairro: 'Centro',
        hasWebsite: profile.websiteQuality !== 'none',
        instagramHandle: profile.hasInstagram ? inventedHandle(name) : null,
        websiteQuality: profile.websiteQuality,
        openingHours: null,
        topReviews: null,
      };
    });
  }
}
