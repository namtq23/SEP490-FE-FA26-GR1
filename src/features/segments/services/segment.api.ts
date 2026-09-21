import type {
  NationalitySegment,
  SegmentStats,
  SegmentQuery,
  CreateSegmentInput,
  UpdateSegmentInput,
  LinkedServiceItem,
  Country,
  NationalitySegmentService,
} from './segment.types';
import type { Paginated, Id } from '@/types/common';
import { httpClient } from '@/services/httpClient';

export const nationalitySegmentApiService: NationalitySegmentService = {
  async getStats(): Promise<SegmentStats> {
    return httpClient<SegmentStats>('/admin/nationality-segments/stats');
  },

  async listSegments(query: SegmentQuery = {}): Promise<Paginated<NationalitySegment>> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.region && query.region !== 'all') params.set('region', query.region);
    if (query.isActive !== undefined && query.isActive !== 'all') {
      params.set('isActive', String(query.isActive));
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return httpClient<Paginated<NationalitySegment>>(`/admin/nationality-segments${queryStr}`);
  },

  async getSegmentById(id: Id): Promise<NationalitySegment> {
    return httpClient<NationalitySegment>(`/admin/nationality-segments/${id}`);
  },

  async createSegment(input: CreateSegmentInput): Promise<NationalitySegment> {
    return httpClient<NationalitySegment>('/admin/nationality-segments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateSegment(input: UpdateSegmentInput): Promise<NationalitySegment> {
    return httpClient<NationalitySegment>(`/admin/nationality-segments/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async toggleSegmentStatus(id: Id): Promise<{ id: Id; isActive: boolean }> {
    return httpClient<{ id: Id; isActive: boolean }>(`/admin/nationality-segments/${id}/toggle-status`, {
      method: 'PATCH',
    });
  },

  async deleteSegment(id: Id): Promise<{ success: boolean; message?: string }> {
    return httpClient<{ success: boolean; message?: string }>(`/admin/nationality-segments/${id}`, {
      method: 'DELETE',
    });
  },

  async assignCountries(segmentId: Id, countries: Country[]): Promise<NationalitySegment> {
    return httpClient<NationalitySegment>(`/admin/nationality-segments/${segmentId}/assign-countries`, {
      method: 'POST',
      body: JSON.stringify({ countries }),
    });
  },

  async getLinkedServices(segmentId: Id): Promise<LinkedServiceItem[]> {
    return httpClient<LinkedServiceItem[]>(`/admin/nationality-segments/${segmentId}/linked-services`);
  },

  async getAllAvailableCountries(): Promise<Country[]> {
    return httpClient<Country[]>('/admin/nationality-segments/countries');
  },
};
