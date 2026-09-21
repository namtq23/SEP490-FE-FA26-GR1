import type { Id, Paginated } from '@/types/common';
import { httpClient } from '@/services/httpClient';
import type {
  HotelService,
  HotelQuery,
  HotelSummary,
  HotelDetail,
  HotelOverviewStats,
  CreateHotelInput,
  UpdateHotelInput,
  CreateRoomTypeInput,
  UpdateRoomTypeInput,
  RoomType,
} from './hotel.types';

export const hotelApiService: HotelService = {
  async getHotels(query: HotelQuery = {}): Promise<Paginated<HotelSummary>> {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.area && query.area !== 'all') params.set('area', query.area);
    if (query.star && query.star !== 'all') params.set('star', String(query.star));
    if (query.fiveStarClass && query.fiveStarClass !== 'all') params.set('fiveStarClass', query.fiveStarClass);
    if (query.contractStatus && query.contractStatus !== 'all') params.set('contractStatus', query.contractStatus);
    if (query.status && query.status !== 'all') params.set('status', query.status);

    const qs = params.toString();
    return httpClient<Paginated<HotelSummary>>(`/hotels${qs ? `?${qs}` : ''}`);
  },

  async getHotelStats(): Promise<HotelOverviewStats> {
    return httpClient<HotelOverviewStats>('/hotels/stats');
  },

  async getHotelDetail(id: Id): Promise<HotelDetail> {
    return httpClient<HotelDetail>(`/hotels/${id}`);
  },

  async createHotel(input: CreateHotelInput): Promise<HotelDetail> {
    return httpClient<HotelDetail>('/hotels', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateHotel(input: UpdateHotelInput): Promise<HotelDetail> {
    return httpClient<HotelDetail>(`/hotels/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async toggleHotelStatus(id: Id): Promise<{ id: Id; isActive: boolean }> {
    return httpClient<{ id: Id; isActive: boolean }>(`/hotels/${id}/toggle-status`, {
      method: 'PATCH',
    });
  },

  async deleteHotel(id: Id): Promise<{ success: boolean }> {
    return httpClient<{ success: boolean }>(`/hotels/${id}`, {
      method: 'DELETE',
    });
  },

  async createRoomType(input: CreateRoomTypeInput): Promise<RoomType> {
    return httpClient<RoomType>(`/hotels/${input.hotelId}/room-types`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateRoomType(input: UpdateRoomTypeInput): Promise<RoomType> {
    return httpClient<RoomType>(`/hotels/${input.hotelId}/room-types/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async deleteRoomType(hotelId: Id, roomTypeId: Id): Promise<{ success: boolean }> {
    return httpClient<{ success: boolean }>(`/hotels/${hotelId}/room-types/${roomTypeId}`, {
      method: 'DELETE',
    });
  },

  async toggleRoomTypeStatus(hotelId: Id, roomTypeId: Id): Promise<{ id: Id; isActive: boolean }> {
    return httpClient<{ id: Id; isActive: boolean }>(
      `/hotels/${hotelId}/room-types/${roomTypeId}/toggle-status`,
      {
        method: 'PATCH',
      }
    );
  },
};
