import { USE_MOCK } from '@/services/config';
import { sellerDashboardApiService } from './sellerDashboard.api';
import { sellerDashboardMockService } from './sellerDashboard.mock';
import type { SellerDashboardService } from './sellerDashboard.types';

export const sellerDashboardService: SellerDashboardService = USE_MOCK ? sellerDashboardMockService : sellerDashboardApiService;
