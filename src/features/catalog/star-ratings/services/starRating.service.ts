import { USE_MOCK } from '@/services/config';
import { starRatingApiService } from './starRating.api';
import { starRatingMockService } from './starRating.mock';
import type { StarRatingService } from './starRating.types';

export const starRatingService: StarRatingService = USE_MOCK ? starRatingMockService : starRatingApiService;
