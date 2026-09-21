import { USE_MOCK } from '@/services/config';
import type { QuotationService } from './quotation.types';
import { quotationMockService } from './quotation.mock';
import { quotationApiService } from './quotation.api';

export const quotationService: QuotationService = USE_MOCK ? quotationMockService : quotationApiService;
