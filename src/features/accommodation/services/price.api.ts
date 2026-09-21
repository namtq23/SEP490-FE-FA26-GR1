import { httpClient } from '@/services/httpClient';
import type { Id } from '@/types/common';
import type {
  PriceSheetService,
  Hotel,
  Season,
  MarketSegment,
  PriceSheet,
} from './price.types';

export const priceService: PriceSheetService = {
  getHotels: () => httpClient<Hotel[]>('/hotels'),
  getSeasons: () => httpClient<Season[]>('/seasons'),
  getSegments: () => httpClient<MarketSegment[]>('/market-segments'),
  getPriceSheet: (hotelId: Id, seasonId: Id) =>
    httpClient<PriceSheet>(`/price-sheets?hotelId=${hotelId}&seasonId=${seasonId}`),
  saveDraft: (sheet: PriceSheet) =>
    httpClient<PriceSheet>(`/price-sheets/${sheet.id}/draft`, {
      method: 'PUT',
      body: JSON.stringify(sheet),
    }),
  submitForApproval: (id: Id, note?: string) =>
    httpClient<PriceSheet>(`/price-sheets/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  copyFromSeason: (
    targetHotelId: Id,
    targetSeasonId: Id,
    sourceSeasonId: Id,
    adjustPercent: number
  ) =>
    httpClient<PriceSheet>('/price-sheets/copy-season', {
      method: 'POST',
      body: JSON.stringify({ targetHotelId, targetSeasonId, sourceSeasonId, adjustPercent }),
    }),
  attachPdf: (id: Id, fileName: string, fileSize?: string) =>
    httpClient<PriceSheet>(`/price-sheets/${id}/attach-pdf`, {
      method: 'POST',
      body: JSON.stringify({ fileName, fileSize }),
    }),
};
