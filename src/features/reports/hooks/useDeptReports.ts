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
  }, [activeTab, page, pageSize, search, selectedArea, selectedStar, timeRange]);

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
