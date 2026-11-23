import { useQuery } from '@tanstack/react-query';
import type { ReportPeriod } from '@/features/reports/services/report.types';
import { dashboardService } from '../services/dashboard.service';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { SellerWorkPages } from '../services/seller-work.api';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  myWork: (period: ReportPeriod, pages: SellerWorkPages, userId?: string) =>
    [...dashboardKeys.all, 'my-work', userId, period, pages] as const,
};

export function useMyWork(period: ReportPeriod = 'month', pages: SellerWorkPages = {}) {
  const { user } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.myWork(period, pages, user?.id),
    queryFn: () => dashboardService.myWork(period, pages),
    enabled: !!user,
    staleTime: 0,
  });
}
