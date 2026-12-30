import { Injectable } from '@angular/core';
import { DuplicateLeadError } from '@domain/lead/errors/duplicate-lead.error';
import { LeadNotFoundError } from '@domain/lead/errors/lead-not-found.error';
import { Lead, type LeadSnapshot } from '@domain/lead/entities/lead.entity';
import type {
  LeadFilter,
  LeadPlaceDetails,
  LeadRepository,
  LeadStatsByStatus,
} from '@domain/lead/repositories/lead.repository';
import type { LeadId } from '@domain/lead/value-objects/lead-id.vo';
import type { LeadStatusValue } from '@domain/lead/value-objects/lead-status.vo';
import type { PhoneNumber } from '@domain/lead/value-objects/phone-number.vo';
import type {
  OutreachRepositoryPort,
  RegistrarEnvioParams,
} from '@domain/outreach/outreach.repository';
import type { OutreachEvent } from '@domain/outreach/types';
import { makeDemoData } from './demo-seed';

const WITHOUT_FOLLOWUP: readonly LeadStatusValue[] = [
  'respondeu',
  'proposta',
  'fechado',
  'perdido',
];

/**
 * Faz na memória da página o que o Supabase faz no sistema real.
 * Recarregar a página apaga tudo e devolve os exemplos do início.
 */
@Injectable()
export class DemoRepository implements LeadRepository, OutreachRepositoryPort {
  private readonly leads = new Map<string, LeadSnapshot>();
  private events: OutreachEvent[] = [];

  constructor() {
    const { leads, events } = makeDemoData(new Date());

    for (const lead of leads) {
      this.leads.set(lead.id.getValue(), toSnapshot(lead));
    }
    this.events = [...events];
  }

  async save(lead: Lead): Promise<void> {
    const phone = lead.contactInfo.getPhone();
    const city = lead.location.getCity();
    const isDuplicate =
      phone !== null &&
      [...this.leads.values()].some(
        (saved) => !saved.id.equals(lead.id) && hasPhoneAndCity(saved, phone, city),
      );

    if (isDuplicate) {
      throw new DuplicateLeadError(phone.getValue(), city);
    }

    this.leads.set(lead.id.getValue(), toSnapshot(lead));
  }

  async findById(id: LeadId): Promise<Lead | null> {
    const snapshot = this.leads.get(id.getValue());

    return snapshot === undefined ? null : Lead.reconstitute(snapshot);
  }

  async findAll(filter: LeadFilter = {}): Promise<readonly Lead[]> {
    const direction = filter.sortOrder === 'asc' ? 1 : -1;
    const sortBy = filter.sortBy ?? 'createdAt';
    const found = this.matching(filter).sort(
      (left, right) => direction * (sortValue(left, sortBy) - sortValue(right, sortBy)),
    );
    const from = filter.offset ?? 0;
    const to = filter.limit === undefined ? undefined : from + filter.limit;

    return found.slice(from, to).map((snapshot) => Lead.reconstitute(snapshot));
  }

  async existsByPhoneAndCity(phone: PhoneNumber, city: string): Promise<boolean> {
    return [...this.leads.values()].some((lead) => hasPhoneAndCity(lead, phone, city));
  }

  async existsByGooglePlaceId(googlePlaceId: string): Promise<boolean> {
    return [...this.leads.values()].some((lead) => lead.googlePlaceId === googlePlaceId);
  }

  async updatePlaceDetailsByGooglePlaceId(
    googlePlaceId: string,
    details: LeadPlaceDetails,
  ): Promise<void> {
    for (const [id, lead] of this.leads) {
      if (lead.googlePlaceId === googlePlaceId) {
        this.leads.set(id, {
          ...lead,
          reviewCount: details.reviewCount ?? lead.reviewCount,
          bairro: details.bairro ?? lead.bairro,
          openingHours: details.openingHours ?? lead.openingHours,
          topReviews: details.topReviews ?? lead.topReviews,
        });
      }
    }
  }

  async delete(id: LeadId): Promise<void> {
    if (!this.leads.delete(id.getValue())) {
      throw new LeadNotFoundError(id.getValue());
    }

    this.events = this.events.filter((event) => event.leadId !== id.getValue());
  }

  async count(filter: LeadFilter = {}): Promise<number> {
    return this.matching(filter).length;
  }

  async statsByStatus(): Promise<LeadStatsByStatus> {
    const stats = {
      total: this.leads.size,
      novo: 0,
      contatado: 0,
      respondeu: 0,
      preview_enviado: 0,
      proposta: 0,
      fechado: 0,
      perdido: 0,
    };

    for (const lead of this.leads.values()) {
      stats[lead.status.getValue()] += 1;
    }

    return stats;
  }

  async registrarEnvio(params: RegistrarEnvioParams): Promise<OutreachEvent> {
    const lead = this.requireLead(params.leadId);
    const event: OutreachEvent = {
      id: globalThis.crypto.randomUUID(),
      leadId: params.leadId,
      stage: params.stage,
      variant: params.variant,
      renderedMessage: params.renderedMessage,
      sentAt: new Date(),
    };

    this.events = [event, ...this.events];
    this.leads.set(params.leadId, {
      ...lead,
      currentStage: params.stage,
      stageSentAt: event.sentAt,
      nextFollowupAt: params.nextFollowupAt,
      abVariant: params.variant,
    });

    return event;
  }

  async desfazerUltimoEnvio(leadId: string, eventId: string): Promise<OutreachEvent> {
    const lead = this.requireLead(leadId);
    const [latest] = await this.listarEventosPorLead(leadId);

    if (latest?.id !== eventId) {
      throw new Error('Somente o evento mais recente do lead pode ser desfeito');
    }

    this.events = this.events.filter((event) => event.id !== eventId);
    this.leads.set(leadId, {
      ...lead,
      currentStage: null,
      stageSentAt: null,
      nextFollowupAt: null,
      abVariant: null,
    });

    return latest;
  }

  async listarEventosPorLead(leadId: string): Promise<OutreachEvent[]> {
    return this.events.filter((event) => event.leadId === leadId).sort(latestFirst);
  }

  async listarEventosEntre(inicio: Date, fim: Date): Promise<OutreachEvent[]> {
    return this.events
      .filter((event) => event.sentAt >= inicio && event.sentAt < fim)
      .sort(latestFirst);
  }

  async listarFollowupsPendentes(ate: Date): Promise<Lead[]> {
    return [...this.leads.values()]
      .filter(
        ({ nextFollowupAt, status }) =>
          nextFollowupAt != null &&
          nextFollowupAt <= ate &&
          !WITHOUT_FOLLOWUP.includes(status.getValue()),
      )
      .sort((left, right) => timeOf(left.nextFollowupAt) - timeOf(right.nextFollowupAt))
      .map((snapshot) => Lead.reconstitute(snapshot));
  }

  private requireLead(leadId: string): LeadSnapshot {
    const lead = this.leads.get(leadId);

    if (lead === undefined) {
      throw new LeadNotFoundError(leadId);
    }

    return lead;
  }

  private matching(filter: LeadFilter): LeadSnapshot[] {
    const text = filter.textQuery?.trim().toLowerCase() ?? '';

    return [...this.leads.values()].filter(
      (lead) =>
        (filter.status === undefined || lead.status.equals(filter.status)) &&
        (filter.sector === undefined || lead.sector.equals(filter.sector)) &&
        (filter.city === undefined ||
          lead.location.getCityNormalized() === filter.city.trim().toLowerCase()) &&
        (filter.hasWebsite === undefined || lead.hasWebsite === filter.hasWebsite) &&
        [lead.businessName.getValue(), lead.location.getCity(), lead.sector.getValue()].some(
          (value) => value.toLowerCase().includes(text),
        ),
    );
  }
}

function toSnapshot(lead: Lead): LeadSnapshot {
  return {
    id: lead.id,
    googlePlaceId: lead.googlePlaceId,
    businessName: lead.businessName,
    sector: lead.sector,
    location: lead.location,
    contactInfo: lead.contactInfo,
    status: lead.status,
    notes: lead.notes,
    rating: lead.rating,
    reviewCount: lead.reviewCount,
    bairro: lead.bairro,
    contactCount: lead.contactCount,
    lastContactAt: lead.lastContactAt,
    hasWebsite: lead.hasWebsite,
    instagramHandle: lead.instagramHandle,
    websiteQuality: lead.websiteQuality,
    leadScore: lead.leadScore,
    openingHours: lead.openingHours,
    topReviews: lead.topReviews,
    previewUrl: lead.previewUrl,
    previewViews: lead.previewViews,
    previewLastViewedAt: lead.previewLastViewedAt,
    currentStage: lead.currentStage,
    stageSentAt: lead.stageSentAt,
    nextFollowupAt: lead.nextFollowupAt,
    abVariant: lead.abVariant,
    createdAt: lead.createdAt,
  };
}

function hasPhoneAndCity(lead: LeadSnapshot, phone: PhoneNumber, city: string): boolean {
  return (
    lead.contactInfo.getPhone()?.equals(phone) === true &&
    lead.location.getCityNormalized() === city.trim().toLowerCase()
  );
}

function sortValue(lead: LeadSnapshot, field: NonNullable<LeadFilter['sortBy']>): number {
  const value = lead[field];

  return value instanceof Date ? value.getTime() : (value ?? -1);
}

function latestFirst(left: OutreachEvent, right: OutreachEvent): number {
  return right.sentAt.getTime() - left.sentAt.getTime();
}

function timeOf(date: Date | null | undefined): number {
  return date?.getTime() ?? 0;
}
