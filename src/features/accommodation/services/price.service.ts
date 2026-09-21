import { USE_MOCK } from '@/services/config';
import { priceService as mock } from './price.mock';
import { priceService as real } from './price.api';
import type { PriceSheetService } from './price.types';

export const priceService: PriceSheetService = USE_MOCK ? mock : real;
