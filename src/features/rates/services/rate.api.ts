import { HttpError } from '@/lib/http-client';
import type { RateService } from './rate.service';
import { searchRepository } from './rate-repository.api';

export const rateApi: RateService = {
  search: searchRepository,
  getEntries: async (cellIds, useDate) =>
    (await searchRepository({ useDate, onlyValid: false })).filter((row) => cellIds.includes(row.cellId)),
  itemRates: async (serviceItemIds, useDate) =>
    (await searchRepository({ useDate, onlyValid: false })).filter((row) =>
      serviceItemIds.includes(row.serviceItemId),
    ),
  versions: async () => {
    throw new HttpError(501, 'API Kho giá chưa cung cấp lịch sử phiên bản bảng giá');
  },
};
