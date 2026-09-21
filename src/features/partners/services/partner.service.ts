import { USE_MOCK } from '@/services/config';
import type { PartnerService } from './partner.types';
import { partnerMockService } from './partner.mock';
import { partnerApiService } from './partner.api';

export const partnerService: PartnerService = USE_MOCK ? partnerMockService : partnerApiService;
