import { USE_MOCK } from '@/services/config';
import { priceLookupApiService } from './priceLookup.api';
import { priceLookupMockService } from './priceLookup.mock';
import type { PriceLookupService } from './priceLookup.types';

export const priceLookupService: PriceLookupService = USE_MOCK ? priceLookupMockService : priceLookupApiService;
