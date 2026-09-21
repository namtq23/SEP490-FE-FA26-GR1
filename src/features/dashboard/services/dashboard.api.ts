import { httpClient } from '@/services/httpClient';
import type {
  StaffDashboardService,
  StaffDashboardSummary,
  ActionItemPriceSheet,
  SeasonCoverageItem,
  RecentActivity,
  HotelOption,
  SeasonOption,
  QuickCreateInput,
  PriceSheetStatus,
} from './dashboard.types';

export const dashboardService: StaffDashboardService = {
  getSummary: (timeRange = 'month') =>
    httpClient<StaffDashboardSummary>(`/dashboard/staff/summary?timeRange=${timeRange}`),

  getActionItems: (statusFilter: PriceSheetStatus | 'all' = 'all', search = '') =>
    httpClient<ActionItemPriceSheet[]>(
      `/dashboard/staff/action-items?status=${statusFilter}&search=${encodeURIComponent(search)}`
    ),

  getSeasonCoverage: () =>
    httpClient<SeasonCoverageItem[]>('/dashboard/staff/season-coverage'),

  getRecentActivities: () =>
    httpClient<RecentActivity[]>('/dashboard/staff/recent-activities'),

  getHotelOptions: () =>
    httpClient<HotelOption[]>('/hotels/options'),

  getSeasonOptions: () =>
    httpClient<SeasonOption[]>('/seasons/options'),

  createQuickPriceSheet: (input: QuickCreateInput) =>
    httpClient<ActionItemPriceSheet>('/price-sheets/quick-create', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};
