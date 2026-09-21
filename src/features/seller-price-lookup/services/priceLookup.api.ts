import { httpClient } from '@/services/httpClient';
import type { PriceLookupRate, PriceLookupService } from './priceLookup.types';

export const priceLookupApiService: PriceLookupService = {
  listRates: () => httpClient<PriceLookupRate[]>('/seller/price-lookup'),
};
