import type { Id, Paginated } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type {
  PartnerService,
  PartnerQuery,
  PartnerSummary,
  PartnerDetail,
  PartnerOverviewStats,
  CreatePartnerInput,
  UpdatePartnerInput,
  CreateServiceItemInput,
  UpdateServiceItemInput,
  ServiceItem,
} from './partner.types';

export const partnerApiService: PartnerService = {
  async getPartners(query: PartnerQuery = {}): Promise<Paginated<PartnerSummary>> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.serviceType && query.serviceType !== 'all') params.set('serviceType', query.serviceType);
    if (query.area && query.area !== 'all') params.set('area', query.area);
    if (query.tier && query.tier !== 'all') params.set('tier', query.tier);
    if (query.contractStatus && query.contractStatus !== 'all') params.set('contractStatus', query.contractStatus);
    if (query.status && query.status !== 'all') params.set('status', query.status);

    const qs = params.toString();
    return httpClient<Paginated<PartnerSummary>>(`/partners${qs ? `?${qs}` : ''}`);
  },

  async getPartnerStats(): Promise<PartnerOverviewStats> {
    return httpClient<PartnerOverviewStats>('/partners/stats');
  },

  async getPartnerDetail(id: Id): Promise<PartnerDetail> {
    return httpClient<PartnerDetail>(`/partners/${id}`);
  },

  async createPartner(input: CreatePartnerInput): Promise<PartnerDetail> {
    return httpClient<PartnerDetail>('/partners', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updatePartner(input: UpdatePartnerInput): Promise<PartnerDetail> {
    return httpClient<PartnerDetail>(`/partners/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async togglePartnerStatus(id: Id): Promise<{ id: Id; isActive: boolean }> {
    return httpClient<{ id: Id; isActive: boolean }>(`/partners/${id}/toggle-status`, {
      method: 'PATCH',
    });
  },

  async deletePartner(id: Id): Promise<{ success: boolean }> {
    return httpClient<{ success: boolean }>(`/partners/${id}`, {
      method: 'DELETE',
    });
  },

  async createServiceItem(input: CreateServiceItemInput): Promise<ServiceItem> {
    return httpClient<ServiceItem>(`/partners/${input.partnerId}/services`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateServiceItem(input: UpdateServiceItemInput): Promise<ServiceItem> {
    return httpClient<ServiceItem>(`/partners/services/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async deleteServiceItem(partnerId: Id, serviceId: Id): Promise<{ success: boolean }> {
    return httpClient<{ success: boolean }>(`/partners/${partnerId}/services/${serviceId}`, {
      method: 'DELETE',
    });
  },

  async toggleServiceItemStatus(partnerId: Id, serviceId: Id): Promise<{ id: Id; isActive: boolean }> {
    return httpClient<{ id: Id; isActive: boolean }>(`/partners/${partnerId}/services/${serviceId}/toggle-status`, {
      method: 'PATCH',
    });
  },
};
