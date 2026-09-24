import { useState, useEffect, useCallback } from 'react';
import type {
  PriceVarianceRow,
  ExceptionAuditItem,
  SeasonProgressData,
  ReportFilterQuery,
  ExportReportOptions,
  TimeRange,
} from '../services/report.types';
import { reportService } from '../services/report.service';

export type ReportTab = 'variance' | 'exceptions' | 'coverage';

export function useDeptReports() {
  const [activeTab, setActiveTab] = useState<ReportTab>('variance');
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [selectedStar, setSelectedStar] = useState<3 | 4 | 5 | 'all'>('all');
  const [timeRange, setTimeRange] = useState<TimeRange>('month');

  // Bộ lọc khoảng thời gian
  const [startDate, setStartDateState] = useState<string>('');
  const [endDate, setEndDateState] = useState<string>('');
  const [datePreset, setDatePreset] = useState<string>('all');

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [priceVariances, setPriceVariances] = useState<PriceVarianceRow[]>([]);
  const [varianceTotal, setVarianceTotal] = useState(0);

  const [exceptions, setExceptions] = useState<ExceptionAuditItem[]>([]);
  const [exceptionTotal, setExceptionTotal] = useState(0);

  const [coverageData, setCoverageData] = useState<SeasonProgressData>();

  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [error, setError] = useState<string>();

  const setStartDate = (date: string) => {
    setStartDateState(date);
    setDatePreset('custom');
    setPage(1);
  };

  const setEndDate = (date: string) => {
    setEndDateState(date);
    setDatePreset('custom');
    setPage(1);
  };

  const clearDateFilter = () => {
    setStartDateState('');
    setEndDateState('');
    setDatePreset('all');
    setPage(1);
  };

  const handlePresetChange = (preset: string) => {
    setDatePreset(preset);
    setPage(1);
    switch (preset) {
      case 'summer_2026':
        setStartDateState('2026-05-01');
        setEndDateState('2026-08-31');
        break;
      case 'autumn_2026':
        setStartDateState('2026-09-01');
        setEndDateState('2026-11-30');
        break;
      case 'winter_2026':
        setStartDateState('2026-12-01');
        setEndDateState('2026-12-31');
        break;
      case 'spring_2026':
        setStartDateState('2026-01-15');
        setEndDateState('2026-04-30');
        break;
      case 'q2_2026':
        setStartDateState('2026-04-01');
        setEndDateState('2026-06-30');
        break;
      case 'q3_2026':
        setStartDateState('2026-07-01');
        setEndDateState('2026-09-30');
        break;
      case 'all':
      default:
        setStartDateState('');
        setEndDateState('');
        break;
    }
  };

  const loadReportData = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const query: ReportFilterQuery = {
        page,
        pageSize,
        search,
        area: selectedArea === 'all' ? undefined : selectedArea,
        star: selectedStar,
        timeRange,
        startDate: startDate.trim() || undefined,
        endDate: endDate.trim() || undefined,
      };

      if (activeTab === 'variance') {
        const res = await reportService.getPriceVarianceReport(query);
        setPriceVariances(res.items);
        setVarianceTotal(res.total);
      } else if (activeTab === 'exceptions') {
        const res = await reportService.getExceptionAuditList(query);
        setExceptions(res.items);
        setExceptionTotal(res.total);
      } else if (activeTab === 'coverage') {
        const data = await reportService.getSeasonProgress();
        setCoverageData(data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, pageSize, search, selectedArea, selectedStar, timeRange, startDate, endDate]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  const exportReportFile = async (options: ExportReportOptions) => {
    setExportLoading(true);
    try {
      const result = await reportService.exportReport(options);
      return result;
    } finally {
      setExportLoading(false);
    }
  };

  return {
    activeTab,
    setActiveTab,
    search,
    setSearch,
    selectedArea,
    setSelectedArea,
    selectedStar,
    setSelectedStar,
    timeRange,
    setTimeRange,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    datePreset,
    handlePresetChange,
    clearDateFilter,
    page,
    setPage,
    pageSize,
    priceVariances,
    varianceTotal,
    exceptions,
    exceptionTotal,
    coverageData,
    loading,
    exportLoading,
    error,
    exportReportFile,
    reload: loadReportData,
  };
}
