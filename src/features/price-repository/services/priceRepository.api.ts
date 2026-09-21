import type {
  PriceRepositoryService,
  PriceRepositoryItem,
  PriceRepositoryStats,
  PriceVersionHistoryItem,
  PriceRepositoryQuery,
} from './priceRepository.types';
import type { Paginated, Id } from '@/types/common';
import { httpClient } from '@/services/httpClient';

export const priceRepositoryApiService: PriceRepositoryService = {
  async getStats(): Promise<PriceRepositoryStats> {
    return httpClient<PriceRepositoryStats>('/department/price-repository/stats');
  },

  async listRepository(query: PriceRepositoryQuery = {}): Promise<Paginated<PriceRepositoryItem>> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.area && query.area !== 'all') params.set('area', query.area);
    if (query.star && query.star !== 'all') params.set('star', String(query.star));
    if (query.year && query.year !== 'all') params.set('year', String(query.year));
    if (query.contractStatus && query.contractStatus !== 'all') {
      params.set('contractStatus', query.contractStatus);
    }
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    return httpClient<Paginated<PriceRepositoryItem>>(`/department/price-repository${queryStr}`);
  },

  async getItemById(id: Id): Promise<PriceRepositoryItem> {
    return httpClient<PriceRepositoryItem>(`/department/price-repository/${id}`);
  },

  async getVersionHistory(hotelId: Id): Promise<PriceVersionHistoryItem[]> {
    return httpClient<PriceVersionHistoryItem[]>(`/department/price-repository/hotel/${hotelId}/history`);
  },

  async exportRepository(query: PriceRepositoryQuery = {}): Promise<{ downloadUrl: string; fileName: string }> {
    return httpClient<{ downloadUrl: string; fileName: string }>('/department/price-repository/export', {
      method: 'POST',
      body: JSON.stringify(query),
    });
  },
};
