import { useState, useEffect, useCallback } from 'react';
import type {
  DeptKpiSummary,
  SeasonProgressData,
  StaffPerformanceItem,
  TimeRange,
} from '../services/report.types';
import { reportService } from '../services/report.service';

export function useDeptDashboard() {
  const [summary, setSummary] = useState<DeptKpiSummary>();
  const [seasonProgress, setSeasonProgress] = useState<SeasonProgressData>();
  const [staffPerformance, setStaffPerformance] = useState<StaffPerformanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [timeRange, setTimeRange] = useState<TimeRange>('month');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [sum, progress, staff] = await Promise.all([
        reportService.getKpiSummary(timeRange),
        reportService.getSeasonProgress(),
        reportService.getStaffPerformance(),
      ]);
      setSummary(sum);
      setSeasonProgress(progress);
      setStaffPerformance(staff);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    summary,
    seasonProgress,
    staffPerformance,
    loading,
    error,
    timeRange,
    setTimeRange,
    reload: loadData,
  };
}
