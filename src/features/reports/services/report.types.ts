import type { Id, Paginated, ListQuery } from '@/types/common';

export type TimeRange = 'week' | 'month' | 'quarter' | 'year';

export interface DeptKpiSummary {
  totalManagedHotels: number;
  seasonCoverageRate: number; // % hoàn thành bảng giá mùa kế tiếp
  seasonCoverageGrowth: number; // % so với cùng kỳ năm trước
  pendingApprovalCount: number;
  overduePendingCount: number; // Quá 48h chưa duyệt
  returnedRate: number; // % tỷ lệ bị trả về
  avgApprovalHours: number; // Thời gian duyệt trung bình (giờ)
  firstTimeApprovalRate: number; // % duyệt lần 1
  activeExceptionsCount: number; // Số ngoại lệ giá đang hiệu lực
}

export interface AreaProgressItem {
  areaId: Id;
  areaName: string;
  totalHotels: number;
  completedHotels: number;
  pendingHotels: number;
  coveragePercent: number;
  targetDate: string;
  isUrgent?: boolean;
}

export interface StarRatingProgressItem {
  starRating: 3 | 4 | 5;
  starLabel: string;
  fiveStarClass?: 'international' | 'local';
  total: number;
  completed: number;
  coveragePercent: number;
}

export interface SeasonProgressData {
  seasonId: Id;
  seasonName: string;
  seasonType: 'peak' | 'off-peak';
  year: number;
  startDate: string;
  endDate: string;
  overallCoverage: number;
  areaBreakdown: AreaProgressItem[];
  starBreakdown: StarRatingProgressItem[];
}

export interface StaffPerformanceItem {
  id: Id;
  staffName: string;
  staffEmail: string;
  avatarText: string;
  assignedHotels: number;
  submittedSheets: number;
  approvedSheets: number;
  returnedSheets: number;
  firstTimeApprovedRate: number; // %
  avgEntryHours: number; // Giờ nhập trung bình / sheet
  statusRating: 'excellent' | 'good' | 'needs_improvement';
}

export interface PriceVarianceRow extends Record<string, unknown> {
  id: Id;
  hotelId: Id;
  hotelName: string;
  star: 3 | 4 | 5;
  area: string;
  roomType: string;
  seasonName: string;
  seasonType: 'peak' | 'off-peak';
  validFrom: string; // YYYY-MM-DD - Bắt đầu hiệu lực thời gian giá
  validTo: string; // YYYY-MM-DD - Hết hạn hiệu lực thời gian giá
  commonPrice: number; // VND
  offerPriceWestern: number; // Khách Âu - Mỹ
  offerPriceEastAsia: number; // Khách Đông Bắc Á (Hàn, Nhật, Trung)
  offerPriceDomestic: number; // Khách Nội địa
  discountPercentVsPublished: number; // % chiết khấu so với giá công bố
  hasExceptionApplied: boolean;
  status: 'approved' | 'pending' | 'draft';
}

export interface ExceptionAuditItem extends Record<string, unknown> {
  id: Id;
  exceptionCode: string;
  hotelName: string;
  roomType: string;
  segmentName: string;
  reason: string;
  approvedBy: string;
  approvedAt: string;
  discountRate: number; // %
  effectiveFrom: string;
  effectiveTo: string;
  impactScore: 'low' | 'medium' | 'high';
}

export interface ReportFilterQuery extends ListQuery {
  area?: string;
  star?: 3 | 4 | 5 | 'all';
  seasonId?: string;
  timeRange?: TimeRange;
  search?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}

export interface ExportReportOptions {
  reportType: 'price_variance' | 'staff_performance' | 'exceptions' | 'season_coverage';
  format: 'xlsx' | 'pdf' | 'csv';
  includeNotes: boolean;
  timeRange: TimeRange;
  startDate?: string;
  endDate?: string;
}

export interface DeptReportService {
  getKpiSummary(timeRange?: TimeRange): Promise<DeptKpiSummary>;
  getSeasonProgress(seasonId?: string): Promise<SeasonProgressData>;
  getStaffPerformance(): Promise<StaffPerformanceItem[]>;
  getPriceVarianceReport(query?: ReportFilterQuery): Promise<Paginated<PriceVarianceRow>>;
  getExceptionAuditList(query?: ReportFilterQuery): Promise<Paginated<ExceptionAuditItem>>;
  exportReport(options: ExportReportOptions): Promise<{ downloadUrl: string; fileName: string }>;
}
