import { Lead } from '@domain/lead/entities/lead.entity';
import { calculateLeadScore } from '@domain/lead/services/calculate-lead-score';
import { BusinessName } from '@domain/lead/value-objects/business-name.vo';
import { ContactInfo } from '@domain/lead/value-objects/contact-info.vo';
import { Email } from '@domain/lead/value-objects/email.vo';
import { LeadId } from '@domain/lead/value-objects/lead-id.vo';
import { LeadStatus, type LeadStatusValue } from '@domain/lead/value-objects/lead-status.vo';
import { Location } from '@domain/lead/value-objects/location.vo';
import { PhoneNumber } from '@domain/lead/value-objects/phone-number.vo';
import { Sector, type SectorValue } from '@domain/lead/value-objects/sector.vo';
import type { WebsiteQuality } from '@domain/lead/value-objects/website-quality.type';
import { computeNextFollowup } from '@domain/outreach/machine';
import { renderTemplate } from '@domain/outreach/render';
import { getCadenceTemplate } from '@domain/outreach/templates/cadence.templates';
import type { OutreachEvent, OutreachStage } from '@domain/outreach/types';
import { inventedHandle, inventedPhone } from './invented-data';

const DAY_MS = 24 * 60 * 60 * 1000;
const CITY = 'Vila Exemplo';

interface DemoLead {
  readonly name: string;
  readonly sector: SectorValue;
  readonly status: LeadStatusValue;
  readonly website: WebsiteQuality;
  readonly hasInstagram: boolean;
  readonly rating: number;
  readonly reviews: number;
  readonly createdDaysAgo: number;
  /** Última mensagem da cadência e há quantos dias ela saiu. */
  readonly sent?: { readonly stage: OutreachStage; readonly daysAgo: number };
}

const DEMO_LEADS: readonly DemoLead[] = [
  {
    name: 'Unhas Nelvora',
    sector: 'Nail Designers',
    status: 'novo',
    website: 'none',
    hasInstagram: true,
    rating: 4.9,
    reviews: 132,
    createdDaysAgo: 1,
  },
  {
    name: 'Barbearia Trambiel',
    sector: 'Salões & Barbearias',
    status: 'novo',
    website: 'none',
    hasInstagram: false,
    rating: 4.7,
    reviews: 88,
    createdDaysAgo: 2,
  },
  {
    name: 'Estética Ludrine',
    sector: 'Clínicas de Estética',
    status: 'novo',
    website: 'weak',
    hasInstagram: true,
    rating: 4.8,
    reviews: 57,
    createdDaysAgo: 2,
  },
  {
    name: 'Pet Fofuriz',
    sector: 'Clínicas Veterinárias & Pet',
    status: 'contatado',
    website: 'none',
    hasInstagram: true,
    rating: 4.6,
    reviews: 73,
    createdDaysAgo: 5,
    sent: { stage: 'm1a_permissao', daysAgo: 2 },
  },
  {
    name: 'Oficina Torkeval',
    sector: 'Oficinas Mecânicas',
    status: 'contatado',
    website: 'none',
    hasInstagram: false,
    rating: 4.3,
    reviews: 26,
    createdDaysAgo: 8,
    sent: { stage: 'f1_d2', daysAgo: 3 },
  },
  {
    name: 'Restaurante Sabrelim',
    sector: 'Restaurantes',
    status: 'contatado',
    website: 'weak',
    hasInstagram: true,
    rating: 4.5,
    reviews: 214,
    createdDaysAgo: 3,
    sent: { stage: 'm1a_permissao', daysAgo: 0 },
  },
  {
    name: 'Odonto Mirvelo',
    sector: 'Odontologia',
    status: 'respondeu',
    website: 'none',
    hasInstagram: true,
    rating: 4.9,
    reviews: 96,
    createdDaysAgo: 9,
    sent: { stage: 'm3_descoberta', daysAgo: 1 },
  },
  {
    name: 'Academia Vigorath',
    sector: 'Academias & Estúdios',
    status: 'proposta',
    website: 'weak',
    hasInstagram: true,
    rating: 4.4,
    reviews: 151,
    createdDaysAgo: 12,
    sent: { stage: 'm4_proposta', daysAgo: 2 },
  },
  {
    name: 'Padaria Miolenda',
    sector: 'Padarias & Confeitarias',
    status: 'fechado',
    website: 'none',
    hasInstagram: false,
    rating: 4.8,
    reviews: 310,
    createdDaysAgo: 21,
    sent: { stage: 'm4_proposta', daysAgo: 10 },
  },
  {
    name: 'Curso Letrivane',
    sector: 'Escolas & Cursos',
    status: 'perdido',
    website: 'weak',
    hasInstagram: false,
    rating: 4.1,
    reviews: 19,
    createdDaysAgo: 30,
    sent: { stage: 'f3_d12', daysAgo: 14 },
  },
];

export interface DemoData {
  readonly leads: readonly Lead[];
  readonly events: readonly OutreachEvent[];
}

/** Exemplos com datas relativas a hoje, para a fila nunca aparecer vazia. */
export function makeDemoData(now: Date): DemoData {
  const leads: Lead[] = [];
  const events: OutreachEvent[] = [];

  for (const example of DEMO_LEADS) {
    const id = LeadId.generate();
    const sentAt =
      example.sent === undefined ? null : new Date(now.getTime() - example.sent.daysAgo * DAY_MS);
    const instagramHandle = example.hasInstagram ? inventedHandle(example.name) : null;

    leads.push(
      Lead.reconstitute({
        id,
        googlePlaceId: null,
        businessName: BusinessName.create(example.name),
        sector: Sector.create(example.sector),
        location: Location.create({ city: CITY, address: null }),
        contactInfo: ContactInfo.create({
          phone: PhoneNumber.create(inventedPhone(example.name)),
          // O domínio .example é reservado: nenhum e-mail chega a ele
          email: Email.create(`contato@${inventedHandle(example.name)}.example`),
        }),
        status: LeadStatus.create(example.status),
        notes: '',
        rating: example.rating,
        reviewCount: example.reviews,
        bairro: 'Centro',
        contactCount: sentAt === null ? 0 : 1,
        lastContactAt: sentAt,
        hasWebsite: example.website !== 'none',
        instagramHandle,
        websiteQuality: example.website,
        leadScore: calculateLeadScore({
          websiteQuality: example.website,
          instagramHandle,
          hasPhone: true,
          rating: example.rating,
          reviewCount: example.reviews,
        }),
        openingHours: null,
        topReviews: null,
        previewUrl: null,
        previewViews: 0,
        previewLastViewedAt: null,
        currentStage: example.sent?.stage ?? null,
        stageSentAt: sentAt,
        nextFollowupAt:
          example.sent === undefined || sentAt === null
            ? null
            : computeNextFollowup(example.sent.stage, sentAt),
        abVariant: example.sent === undefined ? null : 'A',
        createdAt: new Date(now.getTime() - example.createdDaysAgo * DAY_MS),
      }),
    );

    if (example.sent !== undefined && sentAt !== null) {
      events.push({
        id: globalThis.crypto.randomUUID(),
        leadId: id.getValue(),
        stage: example.sent.stage,
        variant: 'A',
        renderedMessage: renderTemplate(
          getCadenceTemplate(example.sent.stage, id.getValue(), 'A', example.sector),
          {
            nome: example.name,
            cidade: CITY,
            bairro: 'Centro',
            setor: example.sector,
            nota: example.rating,
            avaliacoes: example.reviews,
            previewUrl: null,
            primeiroNome: null,
          },
        ),
        sentAt,
      });
    }
  }

  return { leads, events };
}
