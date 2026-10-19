import { httpClient } from '@/lib/http-client';
import type { DashboardService } from './dashboard.service';

export const dashboardApi: DashboardService = {
  myWork: (period) => httpClient.get('/me/work', { period }),
};
