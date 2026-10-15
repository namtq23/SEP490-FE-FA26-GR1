import { httpClient } from '@/lib/http-client';
import type { RateService } from './rate.service';

export const rateApi: RateService = {
  search: (q) =>
    httpClient.get('/rates', {
      serviceType: q?.serviceType,
      regionId: q?.regionId,
      useDate: q?.useDate,
      segmentId: q?.segmentId,
      onlyValid: q?.onlyValid,
      supplierId: q?.supplierId,
      starTierIds: q?.starTierIds,
      search: q?.search,
    }),
  getEntries: (cellIds, useDate) => httpClient.get('/rates/entries', { cellIds, useDate }),
  itemRates: (serviceItemIds, useDate) => httpClient.get('/rates/items', { serviceItemIds, useDate }),
  versions: (supplierId) => httpClient.get(`/rates/versions/${supplierId}`),
};
