import { useState, useEffect, useCallback } from 'react';
import type {
  StaffDashboardSummary,
  ActionItemPriceSheet,
  SeasonCoverageItem,
  RecentActivity,
  HotelOption,
  SeasonOption,
  PriceSheetStatus,
  QuickCreateInput,
} from '../services/dashboard.types';
import { dashboardService } from '../services/dashboard.service';

export function useStaffDashboard() {
  const [summary, setSummary] = useState<StaffDashboardSummary>();
  const [actionItems, setActionItems] = useState<ActionItemPriceSheet[]>([]);
  const [seasonCoverage, setSeasonCoverage] = useState<SeasonCoverageItem[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [hotelOptions, setHotelOptions] = useState<HotelOption[]>([]);
  const [seasonOptions, setSeasonOptions] = useState<SeasonOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [error, setError] = useState<string>();

  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('month');
  const [statusFilter, setStatusFilter] = useState<PriceSheetStatus | 'all'>('returned');
  const [search, setSearch] = useState('');

  // Tải dữ liệu tổng thể
  const loadFullDashboard = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [sum, items, coverage, activities, hotels, seasons] = await Promise.all([
        dashboardService.getSummary(timeRange),
        dashboardService.getActionItems(statusFilter, search),
        dashboardService.getSeasonCoverage(),
        dashboardService.getRecentActivities(),
        dashboardService.getHotelOptions(),
        dashboardService.getSeasonOptions(),
      ]);
      setSummary(sum);
      setActionItems(items);
      setSeasonCoverage(coverage);
      setRecentActivities(activities);
      setHotelOptions(hotels);
      setSeasonOptions(seasons);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [timeRange, statusFilter, search]);

  // Tải lại riêng bảng Action Items khi đổi filter / search
  const loadActionItemsOnly = useCallback(async () => {
    setItemsLoading(true);
    try {
      const items = await dashboardService.getActionItems(statusFilter, search);
      setActionItems(items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setItemsLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadFullDashboard();
  }, [timeRange]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Nếu không phải lần tải đầu
    if (!loading) {
      loadActionItemsOnly();
    }
  }, [statusFilter, search]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleQuickCreate = async (input: QuickCreateInput) => {
    const newSheet = await dashboardService.createQuickPriceSheet(input);
    // Refresh dashboard stats and items
    await loadFullDashboard();
    return newSheet;
  };

  return {
    summary,
    actionItems,
    seasonCoverage,
    recentActivities,
    hotelOptions,
    seasonOptions,
    loading,
    itemsLoading,
    error,
    timeRange,
    setTimeRange,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    quickCreate: handleQuickCreate,
    reload: loadFullDashboard,
  };
}
