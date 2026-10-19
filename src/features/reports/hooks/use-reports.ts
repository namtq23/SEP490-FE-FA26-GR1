import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Id, ServiceType } from '@/types/common';
import { reportService } from '../services/report.service';
import type { ReportFilter } from '../services/report.types';

export const reportKeys = {
  all: ['reports'] as const,
  summary: (filter: ReportFilter) => [...reportKeys.all, 'summary', filter] as const,
  dashboard: (filter: ReportFilter) => [...reportKeys.all, 'dashboard', filter] as const,
  coverage: (types?: ServiceType[], seasons?: Id[]) =>
    [...reportKeys.all, 'coverage', types ?? [], seasons ?? []] as const,
};

export const useReportSummary = (filter: ReportFilter) =>
  useQuery({ queryKey: reportKeys.summary(filter), queryFn: () => reportService.summary(filter) });

/** Trang Báo cáo: giữ số kỳ cũ khi đổi kỳ để bố cục không nháy. */
export const useReportDashboard = (filter: ReportFilter, enabled = true) =>
  useQuery({
    queryKey: reportKeys.dashboard(filter),
    queryFn: () => reportService.dashboard(filter),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useCoverage = (serviceTypes?: ServiceType[], seasonIds?: Id[]) =>
  useQuery({
    queryKey: reportKeys.coverage(serviceTypes, seasonIds),
    queryFn: () => reportService.coverage(serviceTypes, seasonIds),
  });
