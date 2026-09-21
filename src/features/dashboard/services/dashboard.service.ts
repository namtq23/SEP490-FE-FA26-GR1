import { USE_MOCK } from '@/services/config';
import { dashboardService as mock } from './dashboard.mock';
import { dashboardService as real } from './dashboard.api';
import type { StaffDashboardService } from './dashboard.types';

export const dashboardService: StaffDashboardService = USE_MOCK ? mock : real;
