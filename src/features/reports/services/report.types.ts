import type { Id, ISODate, ISODateTime, ServiceType } from '@/types/common';
import type { QuotationStatus } from '@/features/quotes/services/quotation.types';
import type { Region, Season } from '@/features/settings/services/catalog.types';

export type ReportPeriod = 'month' | 'quarter' | 'year';

export interface ReportFilter {
  period: ReportPeriod;
  /** Ngày bất kỳ trong kỳ (yyyy-MM-dd). */
  anchorDate: string;
  /** Khoá theo bộ phận (Quản lý). */
  serviceTypes?: ServiceType[];
}

export interface ReportKpis {
  quotesCount: number;
  confirmedCount: number;
  closeRatePct: number;
  revenueUsd: number;
  grossMarginUsd: number;
  marginPct: number;
  coveragePct: number;
}

export interface ReportSummary {
  current: ReportKpis;
  previous: ReportKpis;
  periodLabel: string;
}

/** Ô lưới độ phủ: % NCC trong khu vực có bảng Đã duyệt cho mùa. */
export interface CoverageCell {
  regionId: Id;
  seasonId: Id;
  suppliersTotal: number;
  suppliersApproved: number;
  pct: number;
}

/** Chỉ số bấm được từ thẻ KPI → bảng chi tiết lọc sẵn. */
export type ReportMetric = 'quotes' | 'close_rate' | 'revenue' | 'margin' | 'coverage';

export interface MonthPoint {
  /** yyyy-MM. */
  month: string;
  /** "09/26". */
  label: string;
  revenueUsd: number;
  grossMarginUsd: number;
  marginPct: number;
  confirmedCount: number;
}

export interface SegmentCloseRate {
  segmentId: Id;
  sentCount: number;
  confirmedCount: number;
  closeRatePct: number;
}

/** Markup thực tế (báo giá đã xác nhận trong kỳ) vs khoảng mục tiêu của phân khúc. */
export interface SegmentMarkup {
  segmentId: Id;
  targetMinPct: number;
  targetMaxPct: number;
  actualPct: number | null;
  quotesCount: number;
}

/** Dòng báo giá trong bảng chi tiết (số theo phạm vi bộ phận khi bị khoá). */
export interface ReportQuoteRow {
  id: Id;
  code: string;
  partnerName: string;
  segmentId: Id;
  ownerId: Id;
  ownerName: string;
  status: QuotationStatus;
  createdAt: ISODateTime;
  sentAt?: ISODateTime;
  confirmedAt?: ISODateTime;
  revenueUsd: number;
  grossMarginUsd: number;
  marginPct: number;
}

/** NCC chưa có bảng Đã duyệt cho mùa của thẻ độ phủ. */
export interface CoverageGap {
  supplierId: Id;
  supplierName: string;
  regionId: Id;
  serviceType: ServiceType;
}

export interface ReportDashboard extends ReportSummary {
  range: { from: ISODate; to: ISODate };
  monthly: MonthPoint[];
  closeBySegment: SegmentCloseRate[];
  coverage: { regions: Region[]; seasons: Season[]; cells: CoverageCell[] };
  /** Mùa dùng cho thẻ "Độ phủ bảng giá" (mùa chứa ngày neo). */
  coverageSeason: Season | null;
  coverageGaps: CoverageGap[];
  markup: SegmentMarkup[];
  /** Báo giá tạo/gửi/xác nhận trong kỳ hoặc trong các tháng của biểu đồ. */
  quotes: ReportQuoteRow[];
  /** Sàn lãi gộp đang hiệu lực (quy tắc dùng chung); null = không có. */
  marginFloorPct: number | null;
}
