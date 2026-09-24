import { USE_MOCK } from '@/services/config';
import type { ManagerDashboardService } from './manager-dashboard.types';
import { managerDashboardMockService } from './manager-dashboard.mock';
import { managerDashboardApiService } from './manager-dashboard.api';

export const managerDashboardService: ManagerDashboardService = USE_MOCK
  ? managerDashboardMockService
  : managerDashboardApiService;
