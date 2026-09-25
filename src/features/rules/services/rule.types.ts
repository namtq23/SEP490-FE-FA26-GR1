import type { Id, Paginated, ListQuery } from '@/types/common';

export type RuleCategory = 'surcharge' | 'discount' | 'foc' | 'markup' | 'min_stay';
export type RuleTargetType = 'star_rating' | 'season' | 'market_segment' | 'pax_scale' | 'all';
export type FormulaType = 'percentage' | 'fixed_amount' | 'custom';
export type RuleStatus = 'active' | 'inactive';

// Scope criteria: Hạng sao, Phân khúc quốc tịch, Mùa du lịch, Điểm đến
export type StarRating = 3 | 4 | 5;

// Chuẩn hóa Điều kiện kích hoạt (Standardized Condition)
export type RuleConditionType =
  | 'early_bird' // Đặt trước ngày nhận phòng (e.g. >= 45 ngày)
  | 'group_size' // Quy mô đoàn khách (Pax) (e.g. >= 15 khách)
  | 'stay_day' // Ngày trong tuần (e.g. T6, T7 cuối tuần)
  | 'min_nights' // Số đêm lưu trú tối thiểu (e.g. >= 2 đêm)
  | 'booking_volume' // Số phòng đặt (e.g. >= 20 phòng)
  | 'special_event' // Sự kiện / Lễ hội đặc biệt (e.g. DIFF, Countdown)
  | 'payment_term' // Điều kiện thanh toán / Cọc
  | 'all_bookings' // Áp dụng mọi booking
  | 'custom'; // Điều kiện tùy chỉnh khác

export interface StandardizedCondition {
  type: RuleConditionType;
  operator: '>=' | '<=' | '==' | 'in';
  value: number | string;
  unit: string; // 'ngày trước check-in', 'khách', 'phòng', 'đêm', 'T6, T7'...
  description: string; // Chuỗi hiển thị đầy đủ
}

// Chuẩn hóa Mức điều chỉnh (Standardized Adjustment)
export type RuleAdjustmentType =
  | 'percentage_surcharge' // Phụ thu % (e.g. +15%)
  | 'percentage_discount' // Giảm trừ / Chiết khấu % (e.g. -8%)
  | 'fixed_surcharge' // Phụ thu cố định VND (e.g. +800.000đ/phòng/đêm)
  | 'fixed_discount' // Giảm tiền cố định VND (e.g. -200.000đ/đoàn)
  | 'foc_room' // Tặng phòng FOC (e.g. 15+1)
  | 'free_upgrade' // Nâng hạng phòng / Dịch vụ tặng kèm
  | 'markup_margin' // Biên độ Markup lợi nhuận % (e.g. +16%)
  | 'custom';

export interface StandardizedAdjustment {
  type: RuleAdjustmentType;
  value: number;
  unit: string; // '%', 'VNĐ/phòng/đêm', 'VNĐ', 'phòng FOC'
  calculationBasis: string; // 'Giá hợp đồng NET', 'Tổng tiền phòng', 'Đơn giá / đêm', 'Chi phí NET tour'
  description: string;
}

export interface PriceRule extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  category: RuleCategory;
  targetType: RuleTargetType;
  // Phạm vi áp dụng đa chiều
  applicableStarRatings?: StarRating[];
  applicableMarketSegments?: string[];
  applicableSeasons?: string[];
  applicableDestinations?: string[];
  scopeDescription: string;
  // Chuẩn hóa điều kiện & mức điều chỉnh
  condition?: StandardizedCondition;
  adjustment?: StandardizedAdjustment;
  formulaType: FormulaType;
  value: number;
  unit: string;
  status: RuleStatus;
  createdBy: string;
  updatedAt: string;
  description: string;
  exampleCalculation?: string;
}

export type ExceptionType =
  | 'special_discount'
  | 'mandatory_min_stay'
  | 'special_surcharge'
  | 'exclusive_offer';

export type ExceptionStatus = 'active' | 'inactive' | 'expired';

export interface PriceException extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  partnerId: Id;
  partnerName: string;
  // Phạm vi áp dụng đa chiều
  applicableStarRatings?: StarRating[];
  applicableMarketSegments?: string[];
  applicableSeasons?: string[];
  seasonName?: string;
  type: ExceptionType;
  // Chuẩn hóa điều kiện & mức điều chỉnh
  condition?: StandardizedCondition;
  adjustmentDetail?: StandardizedAdjustment;
  conditions: string;
  adjustment: string;
  status: ExceptionStatus;
  validFrom: string;
  validTo: string;
  approvedBy: {
    name: string;
    role: string;
  };
  approvedAt: string;
  documentRef: string;
  note?: string;
}

export interface CreatePriceRuleInput {
  name: string;
  category: RuleCategory;
  targetType: RuleTargetType;
  applicableStarRatings?: StarRating[];
  applicableMarketSegments?: string[];
  applicableSeasons?: string[];
  applicableDestinations?: string[];
  scopeDescription: string;
  condition?: StandardizedCondition;
  adjustment?: StandardizedAdjustment;
  formulaType: FormulaType;
  value: number;
  unit: string;
  description: string;
  exampleCalculation?: string;
}

export interface CreatePriceExceptionInput {
  name: string;
  partnerName: string;
  applicableStarRatings?: StarRating[];
  applicableMarketSegments?: string[];
  applicableSeasons?: string[];
  seasonName?: string;
  type: ExceptionType;
  condition?: StandardizedCondition;
  adjustmentDetail?: StandardizedAdjustment;
  conditions: string;
  adjustment: string;
  validFrom: string;
  validTo: string;
  documentRef: string;
  note?: string;
}

// === CẤU TRÚC PHÂN TÍCH CHÍNH SÁCH MARKUP LỢI NHUẬN ===
export interface MarkupAnalysisItem {
  id: string;
  segmentCode: string;
  segmentName: string;
  starRating: StarRating;
  seasonName: string;
  seasonType: 'peak' | 'off-peak' | 'shoulder' | 'holiday';
  targetMarginPercent: number; // Mức Markup mục tiêu (%)
  actualMarginPercent: number; // Mức Markup thực tế chốt (%)
  variancePercent: number; // Chênh lệch = actual - target (%)
  tourCount: number; // Số lượng tour đã bán
  totalRevenueVnd: number; // Doanh thu tour ước tính (VND)
  status: 'exceeded' | 'on_track' | 'warning' | 'critical'; // Vượt, Đạt, Cảnh báo, Nguy cấp
  riskAssessment: string; // Đánh giá rủi ro lợi nhuận
  suggestedSolution: string; // Giải pháp đề xuất cho Manager
}

export interface MarkupDashboardData {
  avgTargetMargin: number;
  avgActualMargin: number;
  overallVariance: number;
  totalToursCount: number;
  warningToursCount: number;
  criticalToursCount: number;
  items: MarkupAnalysisItem[];
}

export interface RuleService {
  listRules(query?: ListQuery & { category?: string; status?: string; starRating?: string; season?: string }): Promise<Paginated<PriceRule>>;
  getRuleById(id: Id): Promise<PriceRule>;
  createRule(input: CreatePriceRuleInput): Promise<PriceRule>;
  updateRule(id: Id, input: Partial<CreatePriceRuleInput>): Promise<PriceRule>;
  toggleRuleStatus(id: Id): Promise<PriceRule>;
  removeRule(id: Id): Promise<void>;

  listExceptions(query?: ListQuery & { status?: string; partnerId?: string; starRating?: string; season?: string }): Promise<Paginated<PriceException>>;
  getExceptionById(id: Id): Promise<PriceException>;
  createException(input: CreatePriceExceptionInput): Promise<PriceException>;
  updateException(id: Id, input: Partial<CreatePriceExceptionInput>): Promise<PriceException>;
  toggleExceptionStatus(id: Id): Promise<PriceException>;
  removeException(id: Id): Promise<void>;

  getMarkupAnalysis(filters?: { season?: string; starRating?: string }): Promise<MarkupDashboardData>;
}
