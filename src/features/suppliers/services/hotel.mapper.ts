import type { EquivalentTier, StarTier } from '@/features/settings/services/catalog.types';
import type { Id } from '@/types/common';
import type { HotelRoomType } from './service-item.types';

/** Hạng tương đương: BE viết hoa (`INTERNATIONAL`), FE viết thường (`international`). */
export type ApiEquivalentTier = Uppercase<EquivalentTier>;

/** `Hotel` của BE (`/suppliers/:id/hotels`, `/hotels/:id`). */
export interface ApiHotel {
  id: number;
  supplierId: number;
  name: string;
  address: string | null;
  starRating: number | null;
  equivalentTier: ApiEquivalentTier | null;
}

export interface ApiRoomType {
  id: number;
  hotelId: number;
  name: string;
  nameEn: string | null;
  nameZh: string | null;
  maxOccupancy: number;
  bedType: string | null;
  isRoh: boolean;
}

export interface ApiHotelDetail extends ApiHotel {
  roomTypes: ApiRoomType[];
}

/**
 * Hạng phòng BE → mục dịch vụ FE. BE (và DB 57 bảng) chưa có mã, diện tích, ngưng dùng, thứ tự
 * (BE-ACC-13 / gói schema đợt 2): mã hiển thị tạm `RT-<id>`, luôn đang dùng.
 */
export function toRoomTypeItem(rt: ApiRoomType, supplierId: Id, sortOrder = 0): HotelRoomType {
  return {
    id: String(rt.id),
    supplierId,
    type: 'hotel',
    code: `RT-${rt.id}`,
    name: rt.name,
    nameEn: rt.nameEn ?? undefined,
    nameZh: rt.nameZh ?? undefined,
    active: (rt as { isActive?: boolean }).isActive ?? true,
    sortOrder,
    isRoh: rt.isRoh,
    capacity: rt.maxOccupancy,
  };
}

/** Body tạo/sửa hạng phòng: chỉ các cột BE có. */
export const toRoomTypeBody = (item: Pick<HotelRoomType, 'name' | 'nameEn' | 'nameZh' | 'capacity' | 'isRoh'>) => ({
  name: item.name,
  nameEn: item.nameEn?.trim() || undefined,
  nameZh: item.nameZh?.trim() || undefined,
  maxOccupancy: item.capacity,
  isRoh: item.isRoh,
});

/** Hạng sao FE (danh mục StarTier) ↔ `starRating` + `equivalentTier` của khách sạn BE. */
export function starTierOf(hotel: ApiHotel, tiers: StarTier[]): StarTier | undefined {
  return tiers.find(
    (t) => t.stars === hotel.starRating && t.equivalentTier.toUpperCase() === hotel.equivalentTier,
  );
}

export function hotelBody(
  supplier: { name: string; address?: string },
  tier: StarTier | undefined,
): Pick<ApiHotel, 'name' | 'address' | 'starRating' | 'equivalentTier'> {
  return {
    name: supplier.name,
    address: supplier.address || null,
    starRating: tier?.stars ?? null,
    equivalentTier: tier ? (tier.equivalentTier.toUpperCase() as ApiEquivalentTier) : null,
  };
}
