import { USE_MOCK } from '@/lib/config';
import type { Id, ServiceType } from '@/types/common';
import type { CoverageCell, ReportDashboard, ReportFilter, ReportSummary } from './report.types';
import { reportApi } from './report.api';
import { reportMock } from './report.mock';

/** Báo cáo & KPI (CAP-16) — tính từ cùng kho với các màn khác. */
export interface ReportService {
  summary(filter: ReportFilter): Promise<ReportSummary>;
  coverage(serviceTypes?: ServiceType[], seasonIds?: Id[]): Promise<CoverageCell[]>;
  /** Toàn bộ trang Báo cáo cho một kỳ (KPI, chuỗi theo tháng, độ phủ, markup, bảng chi tiết). */
  dashboard(filter: ReportFilter): Promise<ReportDashboard>;
}

export const reportService: ReportService = USE_MOCK ? reportMock : reportApi;
