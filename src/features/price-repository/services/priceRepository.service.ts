import { USE_MOCK } from '@/services/config';
import type { PriceRepositoryService } from './priceRepository.types';
import { priceRepositoryMockService } from './priceRepository.mock';
import { priceRepositoryApiService } from './priceRepository.api';

export const priceRepositoryService: PriceRepositoryService = USE_MOCK
  ? priceRepositoryMockService
  : priceRepositoryApiService;

export * from './priceRepository.types';
