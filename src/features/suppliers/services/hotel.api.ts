import { httpClient } from '@/lib/http-client';
import { catalogService } from '@/features/settings/services/catalog.service';
import type { Id } from '@/types/common';
import {
  hotelBody,
  starTierOf,
  toRoomTypeBody,
  toRoomTypeItem,
  type ApiHotel,
  type ApiHotelDetail,
  type ApiRoomType,
} from './hotel.mapper';
import type { HotelRoomType } from './service-item.types';
import type { SupplierProfile } from './supplier-view.types';
import type { SupplierInput } from './supplier.types';

/**
 * FE coi NCC lưu trú = 1 khách sạn (`supplier.hotel`); BE/DB cho NCC có N khách sạn.
 * Quy ước khi nối API: dùng khách sạn đầu tiên của NCC, chưa có thì tạo theo tên/địa chỉ NCC.
 */

const firstHotel = async (supplierId: Id) =>
  (await httpClient.get<ApiHotel[]>(`/suppliers/${supplierId}/hotels`))[0];

async function tierFor(starTierId: Id | undefined) {
  if (!starTierId) return undefined;
  return (await catalogService.listStarTiers()).find((t) => t.id === starTierId);
}

/** Tạo hoặc cập nhật khách sạn của NCC theo form NCC (tên, địa chỉ, hạng sao). */
export async function saveSupplierHotel(supplierId: Id, input: SupplierInput) {
  const body = hotelBody(input, await tierFor(input.hotel?.starTierId));
  const hotel = await firstHotel(supplierId);
  return hotel
    ? httpClient.patch<ApiHotel>(`/hotels/${hotel.id}`, body)
    : httpClient.post<ApiHotel>(`/suppliers/${supplierId}/hotels`, body);
}

/** Hồ sơ NCC lưu trú: thêm hạng sao + danh sách hạng phòng từ khách sạn (gọi API theo id). */
export async function withHotel(profile: SupplierProfile): Promise<SupplierProfile> {
  const hotel = await firstHotel(profile.supplier.id);
  if (!hotel) return profile;
  const [detail, tiers] = await Promise.all([
    httpClient.get<ApiHotelDetail>(`/hotels/${hotel.id}`),
    catalogService.listStarTiers(),
  ]);
  const tier = starTierOf(detail, tiers);
  return {
    ...profile,
    supplier: {
      ...profile.supplier,
      address: profile.supplier.address || detail.address || '',
      hotel: { starTierId: tier?.id ?? '' },
    },
    starTierName: tier?.name,
    scale: tier?.name ?? (detail.starRating ? `${detail.starRating}★` : ''),
    serviceCount: detail.roomTypes.length,
    items: detail.roomTypes.map((rt, i) => toRoomTypeItem(rt, profile.supplier.id, i + 1)),
  };
}

/** Chi tiết hạng phòng (sheet sửa luôn gọi API theo id). */
export async function getRoomType(id: Id): Promise<HotelRoomType> {
  const rt = await httpClient.get<ApiRoomType & { supplier: { id: number } }>(`/room-types/${id}`);
  return toRoomTypeItem(rt, String(rt.supplier.id));
}

/** Thêm/sửa hạng phòng; NCC chưa có khách sạn thì tạo khách sạn trước. */
export async function saveRoomType(input: Omit<HotelRoomType, 'id'>, id?: Id): Promise<HotelRoomType> {
  if (id) {
    const rt = await httpClient.patch<ApiRoomType>(`/room-types/${id}`, toRoomTypeBody(input));
    return toRoomTypeItem(rt, input.supplierId, input.sortOrder);
  }
  let hotel = await firstHotel(input.supplierId);
  if (!hotel) {
    const supplier = await httpClient.get<{ name: string; address: string | null }>(
      `/suppliers/${input.supplierId}`,
    );
    hotel = await httpClient.post<ApiHotel>(`/suppliers/${input.supplierId}/hotels`, {
      name: supplier.name,
      address: supplier.address,
    });
  }
  const rt = await httpClient.post<ApiRoomType>(`/hotels/${hotel.id}/room-types`, toRoomTypeBody(input));
  return toRoomTypeItem(rt, input.supplierId, input.sortOrder);
}
