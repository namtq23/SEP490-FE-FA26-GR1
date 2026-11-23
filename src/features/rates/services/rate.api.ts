import { HttpError } from '@/lib/http-client';
import type { RateService } from './rate.service';
import { getRepositoryEntries, getRepositoryItemRates, searchRepository } from './rate-repository.api';

export const rateApi: RateService = {
  search: searchRepository,
  getEntries: getRepositoryEntries,
  itemRates: getRepositoryItemRates,
  versions: async () => {
    throw new HttpError(501, 'API Kho giá chưa cung cấp lịch sử phiên bản bảng giá');
  },
};
