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
import {
  mockDeptKpi,
  mockSeasonProgress,
  mockStaffPerformance,
  mockPriceVarianceList,
  mockExceptionAuditList,
} from '../mocks/reports.fixture';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export const reportMockService: DeptReportService = {
  async getKpiSummary(timeRange: TimeRange = 'month'): Promise<DeptKpiSummary> {
    await delay();
    if (timeRange === 'week') {
      return {
        ...mockDeptKpi,
        pendingApprovalCount: 6,
        overduePendingCount: 1,
        seasonCoverageGrowth: 3.5,
      };
    }
    if (timeRange === 'quarter') {
      return {
        ...mockDeptKpi,
        seasonCoverageRate: 91.2,
        pendingApprovalCount: 22,
        seasonCoverageGrowth: 18.5,
      };
    }
    return mockDeptKpi;
  },

  async getSeasonProgress(): Promise<SeasonProgressData> {
    await delay();
    return mockSeasonProgress;
  },

  async getStaffPerformance(): Promise<StaffPerformanceItem[]> {
    await delay();
    return mockStaffPerformance;
  },

  async getPriceVarianceReport(query: ReportFilterQuery = {}): Promise<Paginated<PriceVarianceRow>> {
    await delay();
    let filtered = [...mockPriceVarianceList];

    if (query.search?.trim()) {
      const q = query.search.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.hotelName.toLowerCase().includes(q) ||
          item.area.toLowerCase().includes(q) ||
          item.roomType.toLowerCase().includes(q)
      );
    }

    if (query.area && query.area !== 'all') {
      filtered = filtered.filter((item) => item.area === query.area);
    }

    if (query.star && query.star !== 'all') {
      filtered = filtered.filter((item) => item.star === query.star);
    }

    if (query.startDate) {
      filtered = filtered.filter((item) => item.validTo >= query.startDate!);
    }

    if (query.endDate) {
      filtered = filtered.filter((item) => item.validFrom <= query.endDate!);
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const paginatedItems = filtered.slice(start, start + pageSize);

    return {
      items: paginatedItems,
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getExceptionAuditList(query: ReportFilterQuery = {}): Promise<Paginated<ExceptionAuditItem>> {
    await delay();
    let filtered = [...mockExceptionAuditList];

    if (query.search?.trim()) {
      const q = query.search.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.exceptionCode.toLowerCase().includes(q) ||
          item.hotelName.toLowerCase().includes(q) ||
          item.reason.toLowerCase().includes(q)
      );
    }

    if (query.startDate) {
      filtered = filtered.filter((item) => item.effectiveTo >= query.startDate!);
    }

    if (query.endDate) {
      filtered = filtered.filter((item) => item.effectiveFrom <= query.endDate!);
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const paginatedItems = filtered.slice(start, start + pageSize);

    return {
      items: paginatedItems,
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async exportReport(options: ExportReportOptions): Promise<{ downloadUrl: string; fileName: string }> {
    await delay(700);
    const timeStr = new Date().toISOString().slice(0, 10);
    const ext = options.format;
    const dateRangeSuffix =
      options.startDate && options.endDate
        ? `${options.startDate}_den_${options.endDate}`
        : options.timeRange;
    const fileName = `Bao_Cao_${options.reportType}_${dateRangeSuffix}_${timeStr}.${ext}`;
    return {
      downloadUrl: `#download-mock-${fileName}`,
      fileName,
    };
  },
};
