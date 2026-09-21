import { USE_MOCK } from '@/services/config';
import type { HotelService } from './hotel.types';
import { hotelMockService } from './hotel.mock';
import { hotelApiService } from './hotel.api';

export const hotelService: HotelService = USE_MOCK ? hotelMockService : hotelApiService;
