import { priceRepositoryMockService } from '@/features/price-repository/services/priceRepository.mock';
import type { PriceLookupRate, PriceLookupService } from './priceLookup.types';

export const priceLookupMockService: PriceLookupService = {
  async listRates(): Promise<PriceLookupRate[]> {
    const { items } = await priceRepositoryMockService.listRepository({ page: 1, pageSize: 1000 });
    return items.flatMap((sheet) => sheet.cells.flatMap((cell) => {
      const room = sheet.roomTypes.find((item) => item.id === cell.roomTypeId);
      const segment = sheet.segments.find((item) => item.id === cell.segmentId);
      if (!room || !segment) return [];
      return [{
        id: `${sheet.id}:${room.id}:${segment.id}`,
        sheetId: sheet.id,
        sheetCode: sheet.sheetCode,
        hotelId: sheet.hotelId,
        hotelName: sheet.hotelName,
        area: sheet.area,
        star: sheet.star,
        roomType: room.name,
        capacity: room.capacity,
        segment: segment.name,
        segmentCode: segment.code,
        season: sheet.seasonName,
        validFrom: sheet.validFrom,
        validTo: sheet.validTo,
        contractStatus: sheet.contractStatus,
        contractNumber: sheet.contractNumber,
        netVnd: cell.offerPrice ?? cell.commonPrice,
        surchargeVnd: cell.surcharge ?? 0,
        source: cell.offerPrice != null ? 'offer' : 'common',
        note: cell.note,
      }];
    }));
  },
};
