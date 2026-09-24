import { httpClient } from '@/services/httpClient';
import type {
  DeptReportService,
  DeptKpiSummary,
  SeasonProgressData,
  StaffPerformanceItem,
  PriceVarianceRow,
  ExceptionAuditItem,
  ReportFilterQuery,
  ExportReportOptions,
  TimeRange,
} from './report.types';
import type { Paginated } from '@/types/common';

export const reportApiService: DeptReportService = {
  getKpiSummary: (timeRange: TimeRange = 'month') =>
    httpClient<DeptKpiSummary>(`/reports/department/kpi?timeRange=${timeRange}`),

  getSeasonProgress: (seasonId?: string) =>
    httpClient<SeasonProgressData>(`/reports/department/season-progress${seasonId ? `?seasonId=${seasonId}` : ''}`),

  getStaffPerformance: () =>
    httpClient<StaffPerformanceItem[]>('/reports/department/staff-performance'),

  getPriceVarianceReport: (query: ReportFilterQuery = {}) => {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.area) params.set('area', query.area);
    if (query.star && query.star !== 'all') params.set('star', String(query.star));
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    return httpClient<Paginated<PriceVarianceRow>>(`/reports/department/price-variance?${params.toString()}`);
  },

  getExceptionAuditList: (query: ReportFilterQuery = {}) => {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    return httpClient<Paginated<ExceptionAuditItem>>(`/reports/department/exceptions?${params.toString()}`);
  },

  exportReport: (options: ExportReportOptions) =>
    httpClient<{ downloadUrl: string; fileName: string }>('/reports/department/export', {
      method: 'POST',
      body: JSON.stringify(options),
    }),
};
