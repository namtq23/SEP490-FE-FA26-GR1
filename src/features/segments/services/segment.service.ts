import { USE_MOCK } from '@/services/config';
import type { NationalitySegmentService } from './segment.types';
import { nationalitySegmentMockService } from './segment.mock';
import { nationalitySegmentApiService } from './segment.api';

export const nationalitySegmentService: NationalitySegmentService = USE_MOCK
  ? nationalitySegmentMockService
  : nationalitySegmentApiService;

export * from './segment.types';
