import { USE_MOCK } from '@/lib/config';
import type { ReportPeriod } from '@/features/reports/services/report.types';
import type { MyWork } from './dashboard.types';
import { dashboardApi } from './dashboard.api';
import { dashboardMock } from './dashboard.mock';

/** "Việc của tôi" (CAP-2) — một dashboard, nội dung theo vai trò của người đăng nhập. */
export interface DashboardService {
  myWork(period?: ReportPeriod): Promise<MyWork>;
}

export const dashboardService: DashboardService = USE_MOCK ? dashboardMock : dashboardApi;
