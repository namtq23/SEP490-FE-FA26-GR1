import { httpClient } from '@/services/httpClient';
import type { SellerDashboardData, SellerDashboardService } from './sellerDashboard.types';

export const sellerDashboardApiService: SellerDashboardService = {
  getDashboard: () => httpClient<SellerDashboardData>('/dashboard/seller'),
};
