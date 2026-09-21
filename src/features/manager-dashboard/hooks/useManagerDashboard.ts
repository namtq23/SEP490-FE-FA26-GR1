import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Id } from '@/types/common';
import type {
  ManagerDashboardData,
  ManagerKpiSummary,
  ManagerPendingApprovalItem,
  ManagerRuleHealth,
  ManagerSeasonCoverageItem,
  ManagerPartnerAlertItem,
  ManagerRecentActivityItem,
} from '../services/manager-dashboard.types';
import { managerDashboardService } from '../services/manager-dashboard.service';

export type UrgencyFilter = 'all' | 'urgent' | 'sla_overdue';

export function useManagerDashboard() {
  const [data, setData] = useState<ManagerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('week');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await managerDashboardService.getDashboardData(timeRange);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu Bảng điều khiển Manager');
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const quickApprove = useCallback(
    async (id: Id, comment?: string): Promise<{ success: boolean; message: string }> => {
      try {
        setActionLoading(true);
        const result = await managerDashboardService.quickApproveSheet(id, comment);
        // Refresh local data
        await loadData();
        return { success: true, message: result.message };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Có lỗi khi phê duyệt bảng giá';
        return { success: false, message: msg };
      } finally {
        setActionLoading(false);
      }
    },
    [loadData]
  );

  const returnSheet = useCallback(
    async (id: Id, reason: string): Promise<{ success: boolean; message: string }> => {
      try {
        setActionLoading(true);
        const result = await managerDashboardService.returnSheet(id, reason);
        // Refresh local data
        await loadData();
        return { success: true, message: result.message };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Có lỗi khi hoàn trả bảng giá';
        return { success: false, message: msg };
      } finally {
        setActionLoading(false);
      }
    },
    [loadData]
  );

  // Filtered pending approvals
  const filteredApprovals = useMemo(() => {
    if (!data?.pendingApprovals) return [];

    let list = [...data.pendingApprovals];

    // Filter by urgency
    if (urgencyFilter === 'urgent') {
      list = list.filter((item) => item.isUrgent);
    } else if (urgencyFilter === 'sla_overdue') {
      list = list.filter((item) => item.waitingHours >= 24);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.hotelName.toLowerCase().includes(q) ||
          item.sheetCode.toLowerCase().includes(q) ||
          item.area.toLowerCase().includes(q) ||
          item.seasonName.toLowerCase().includes(q) ||
          item.submittedBy.name.toLowerCase().includes(q)
      );
    }

    return list;
  }, [data?.pendingApprovals, urgencyFilter, searchQuery]);

  return {
    data,
    summary: data?.summary as ManagerKpiSummary | null,
    pendingApprovals: filteredApprovals as ManagerPendingApprovalItem[],
    allPendingCount: data?.pendingApprovals.length ?? 0,
    urgentCount: data?.pendingApprovals.filter((i) => i.isUrgent).length ?? 0,
    slaOverdueCount: data?.pendingApprovals.filter((i) => i.waitingHours >= 24).length ?? 0,
    ruleHealth: (data?.ruleHealth ?? []) as ManagerRuleHealth[],
    seasonCoverage: (data?.seasonCoverage ?? []) as ManagerSeasonCoverageItem[],
    partnerAlerts: (data?.partnerAlerts ?? []) as ManagerPartnerAlertItem[],
    recentActivities: (data?.recentActivities ?? []) as ManagerRecentActivityItem[],
    loading,
    actionLoading,
    error,
    timeRange,
    setTimeRange,
    urgencyFilter,
    setUrgencyFilter,
    searchQuery,
    setSearchQuery,
    reload: loadData,
    quickApprove,
    returnSheet,
  };
}
