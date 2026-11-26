import type { FocPolicy, Id, ISODate, ServiceType } from '@/types/common';
import type { RuleCondition, RuleKind, RuleValue } from '@/features/rules/services/rule.types';
import type { OptionCode } from '../services/quotation.types';

/** Quy tắc đã chuẩn hoá cho bộ tính (từ quy tắc chung, ngoại lệ NCC, quy tắc dùng chung đã duyệt). */
export interface PricingRule {
  id: Id;
  name: string;
  kind: RuleKind;
  source: 'rule' | 'exception' | 'shared';
  /** Ngoại lệ: chỉ áp cho NCC này, và thắng quy tắc chung cùng loại. */
  supplierId?: Id;
  value: RuleValue;
  serviceTypes: ServiceType[];
  conditions: RuleCondition[];
  validFrom: ISODate;
  validTo: ISODate;
  enabled: boolean;
  focPolicy?: FocPolicy;
  minNights?: number;
}

export interface PricingSeason {
  id: Id;
  name: string;
  startDate: ISODate;
  endDate: ISODate;
  priority: number;
}

export interface PricingContext {
  rules: PricingRule[];
  seasons: PricingSeason[];
  /** Sàn lãi gộp % (quy tắc dùng chung đã duyệt); null = không có sàn. */
  marginFloorPct: number | null;
  /** Ngày đặt để tính "số ngày đặt trước"; mặc định ngày tạo báo giá. */
  bookingDate?: ISODate;
}

export interface AdjustmentLine {
  ruleId: Id;
  ruleName: string;
  kind: RuleKind;
  source: PricingRule['source'];
  /** Căn cứ, vd "đêm Thứ Bảy 12/12/2026". */
  basis: string;
  unitBeforeUsd: number;
  unitAfterUsd: number;
  /** Số đơn vị tính tiền bị áp. */
  units: number;
  totalUsd: number;
  enabled: boolean;
  disabledReason?: string;
}

export type LineFlagCode =
  | 'expired_before_use'
  | 'upcoming_after_use'
  | 'contract_expired'
  | 'estimate'
  | 'pending_supplier'
  | 'sell_below_cost'
  | 'segment_mismatch';

export interface LineFlag {
  code: LineFlagCode;
  label: string;
  tone: 'warning' | 'danger';
  detail?: string;
}

export interface ItemCalc {
  itemId: Id;
  dayNo: number;
  useDate: ISODate;
  quantity: number;
  focQty: number;
  chargeableQty: number;
  costUnitUsd: number;
  /** Giá vốn/đv sau điều chỉnh đang bật. */
  adjustedCostUnitUsd: number;
  markupPct: number;
  quotedUnitUsd: number;
  extraKmCostUsd: number;
  subtotalCostUsd: number;
  subtotalUsd: number;
  adjustments: AdjustmentLine[];
  flags: LineFlag[];
  /** Thuộc tổng của phương án đang chọn. */
  included: boolean;
  /** Phương án của dòng (A = dòng gốc dùng chung). */
  option: OptionCode;
  /** FOC lấy từ quy tắc (khi ô giá không ghi). */
  focFromRuleId?: Id;
  /**
   * E1-06: phụ thu phòng đơn của dòng lưu trú = số phòng đơn × số đêm × đơn giá bán (NET × (1 + markup chung)),
   * đã cộng vào tổng báo giá (không gộp vào subtotalUsd của dòng).
   */
  singleSupplement?: {
    rooms: number;
    nights: number;
    unitUsd: number;
    totalUsd: number;
    /** Sale nhập tay tổng phụ thu của dòng (thay số tự tính). */
    manual?: boolean;
  };
}

export interface QuotationTotals {
  totalPersons: number;
  baseCostUsd: number;
  adjustmentsUsd: number;
  totalCostUsd: number;
  totalRevenueUsd: number;
  grossMarginUsd: number;
  /** Lãi gộp / doanh thu × 100. */
  marginPct: number;
  pricePerPaxUsd: number;
  costPerPaxUsd: number;
  /**
   * Tên giữ để tương thích. Báo giá API (E1-06, BE 0045): tổng phụ thu phòng đơn các dòng lưu trú của phương
   * án, đã cộng vào tổng báo giá — không phải mức cho một khách.
   */
  singleSupplementPerPaxUsd: number;
}

export interface OptionTotals extends QuotationTotals {
  code: OptionCode;
  /** Tên hiển thị (Sale đặt, hoặc NCC khác biệt đầu tiên). */
  name?: string;
  /** Có KS cho mọi đêm lưu trú (kể cả "giống A"). */
  complete: boolean;
  /** Có ít nhất một dòng riêng của phương án. */
  hasOwnHotel: boolean;
  /** Đủ KS mọi đêm và có dòng riêng — được đếm vào "≥2 phương án". */
  valid: boolean;
  missingDays: number[];
}

export type WarningCode =
  'margin_below_floor' | 'line_flag' | 'min_stay' | 'option_incomplete' | 'night_without_hotel';

export interface QuoteWarning {
  code: WarningCode;
  message: string;
  detail?: string;
  itemId?: Id;
  dayNo?: number;
}

export type BlockerCode = 'no_pax' | 'sell_below_cost_per_pax' | 'hotel_options_lt_2';

export interface QuoteBlocker {
  code: BlockerCode;
  message: string;
}

export interface AppliedRuleSummary {
  ruleId: Id;
  ruleName: string;
  kind: RuleKind;
  source: PricingRule['source'];
  lineCount: number;
  totalUsd: number;
  enabled: boolean;
}

export interface QuotationCalculation {
  items: ItemCalc[];
  totals: QuotationTotals;
  options: OptionTotals[];
  validOptionCount: number;
  appliedRules: AppliedRuleSummary[];
  warnings: QuoteWarning[];
  blockers: QuoteBlocker[];
  canSend: boolean;
  /** "cần +0,46 US$/pax" khi dưới sàn; null nếu đạt. */
  floorGapPerPaxUsd: number | null;
}
