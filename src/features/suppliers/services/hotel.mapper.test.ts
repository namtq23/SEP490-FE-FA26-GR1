import { describe, expect, it } from 'vitest';
import type { StarTier } from '@/features/settings/services/catalog.types';
import { hotelBody, starTierOf, toRoomTypeBody, toRoomTypeItem } from './hotel.mapper';

const tiers: StarTier[] = [
  { id: 't4', code: '4S', name: '4★', stars: 4, equivalentTier: 'standard', sortOrder: 1 },
  { id: 't5i', code: '5I', name: '5★ quốc tế', stars: 5, equivalentTier: 'international', sortOrder: 2 },
];

describe('hotel.mapper', () => {
  it('matches the FE star tier from BE starRating + uppercase equivalentTier', () => {
    const hotel = {
      id: 1,
      supplierId: 3,
      name: 'KS',
      address: null,
      starRating: 5,
      equivalentTier: 'INTERNATIONAL' as const,
    };
    expect(starTierOf(hotel, tiers)?.id).toBe('t5i');
    expect(starTierOf({ ...hotel, equivalentTier: null }, tiers)).toBeUndefined();
  });

  it('builds the hotel body from the supplier form and star tier', () => {
    expect(hotelBody({ name: 'Furama', address: '' }, tiers[1])).toEqual({
      name: 'Furama',
      address: null,
      starRating: 5,
      equivalentTier: 'INTERNATIONAL',
    });
    expect(hotelBody({ name: 'X' }, undefined)).toMatchObject({ starRating: null, equivalentTier: null });
  });

  it('maps room types both ways with only the columns the BE stores', () => {
    const item = toRoomTypeItem(
      { id: 7, hotelId: 1, name: 'Deluxe', nameEn: null, nameZh: null, maxOccupancy: 2, bedType: null, isRoh: true },
      '3',
      2,
    );
    expect(item).toMatchObject({
      id: '7',
      supplierId: '3',
      code: 'RT-7',
      capacity: 2,
      isRoh: true,
      active: true,
      nameEn: undefined,
      nameZh: undefined,
    });
    expect(toRoomTypeBody(item)).toEqual({ name: 'Deluxe', nameEn: undefined, nameZh: undefined, maxOccupancy: 2, isRoh: true });
  });

  it('maps room type nameEn/nameZh through both ways (issue #92)', () => {
    const item = toRoomTypeItem(
      { id: 8, hotelId: 1, name: 'Deluxe', nameEn: 'Deluxe EN', nameZh: '豪华房', maxOccupancy: 2, bedType: null, isRoh: false },
      '3',
      1,
    );
    expect(item).toMatchObject({ nameEn: 'Deluxe EN', nameZh: '豪华房' });
    expect(toRoomTypeBody(item)).toEqual({
      name: 'Deluxe',
      nameEn: 'Deluxe EN',
      nameZh: '豪华房',
      maxOccupancy: 2,
      isRoh: false,
    });
  });
});
