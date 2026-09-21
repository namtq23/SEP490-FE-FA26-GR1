import { httpClient } from '@/services/httpClient';
import type { Id } from '@/types/common';
import type {
  ManagerDashboardService,
  ManagerDashboardData,
} from './manager-dashboard.types';

export const managerDashboardApiService: ManagerDashboardService = {
  getDashboardData: (timeRange = 'week') =>
    httpClient<ManagerDashboardData>(`/dashboard/manager?timeRange=${timeRange}`),

  quickApproveSheet: (id: Id, comment?: string) =>
    httpClient<{ success: boolean; id: Id; message: string }>(`/approval/${id}/quick-approve`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    }),

  returnSheet: (id: Id, reason: string) =>
    httpClient<{ success: boolean; id: Id; message: string }>(`/approval/${id}/return`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};
