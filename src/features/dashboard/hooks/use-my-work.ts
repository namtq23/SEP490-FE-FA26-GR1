import { useQuery } from '@tanstack/react-query';
import type { ReportPeriod } from '@/features/reports/services/report.types';
import { dashboardService } from '../services/dashboard.service';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  myWork: (period: ReportPeriod) => [...dashboardKeys.all, 'my-work', period] as const,
};

export const useMyWork = (period: ReportPeriod = 'month') =>
  useQuery({ queryKey: dashboardKeys.myWork(period), queryFn: () => dashboardService.myWork(period) });
