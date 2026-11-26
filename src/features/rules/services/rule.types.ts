import type { Currency, FocPolicy, Id, ISODate, ISODateTime, ServiceType } from '@/types/common';

/**
 * Quy tắc giá (CAP-14), ngoại lệ NCC và quy tắc dùng chung (CAP-15).
 * Điều kiện chuẩn hoá: "[thuộc tính] [toán tử] [giá trị]" nối bằng VÀ.
 * Phạm vi (hạng sao, phân khúc, mùa, khu vực) cũng là điều kiện `in`; bỏ trống = "Tất cả".
 */
/** 5 loại quy tắc — danh sách cố định (mentor chốt "constant"): không có danh mục/màn thêm loại. */
export const RULE_KINDS = ['surcharge', 'discount', 'foc', 'markup', 'min_stay'] as const;
export type RuleKind = (typeof RULE_KINDS)[number];

/** Quy tắc dùng chung có thêm "sàn lãi gộp" (lãi gộp / doanh thu tối thiểu). */
export const SHARED_RULE_KINDS = [...RULE_KINDS, 'margin_floor'] as const;

/**
 * Loại của ngoại lệ nhà cung cấp: không có Markup — markup là biên lợi nhuận BBK cộng lên giá vốn để ra
 * giá bán, không phải điều khoản khách sạn ghi trong hợp đồng.
 */
export const EXCEPTION_RULE_KINDS: readonly RuleKind[] = RULE_KINDS.filter((k) => k !== 'markup');

/** Loại dịch vụ có quy tắc giá. Không có visa: visa không còn trong báo giá (UC-D09, xử lý ở bước đoàn khách). */
export const RULE_SERVICE_TYPES: readonly ServiceType[] = ['hotel', 'restaurant', 'attraction', 'vehicle'];
/** Min-stay là số đêm lưu trú, không áp dụng cho nhà hàng, vé tham quan và xe. */
export const RULE_KINDS_BY_SERVICE: Record<ServiceType, readonly SharedRuleKind[]> = {
  hotel: SHARED_RULE_KINDS,
  attraction: ['surcharge', 'discount', 'foc', 'markup', 'margin_floor'],
  vehicle: ['surcharge', 'discount', 'foc', 'markup', 'margin_floor'],
  // Nhà hàng tính theo suất: phụ thu (lễ Tết, phòng riêng), giảm giá đoàn, FOC (vd 15+1 suất), markup.
  restaurant: ['surcharge', 'discount', 'foc', 'markup', 'margin_floor'],
  // UC-D09: visa không còn trong báo giá → không có quy tắc giá.
  visa: [],
};
export type SharedRuleKind = (typeof SHARED_RULE_KINDS)[number];

/** Đang áp dụng ⇄ Tạm tắt. Ngoại lệ quá ngày hiệu lực hiển thị "Hết hạn" (tính từ ngày). */
export type RuleStatus = 'active' | 'paused';

export type SharedRuleStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export type ConditionAttribute =
  | 'star_tier'
  | 'segment'
  | 'season'
  | 'region'
  | 'weekday'
  | 'group_size'
  | 'nights'
  | 'days_before'
  | 'event';

export type ConditionOperator = 'in' | 'gte' | 'lte' | 'between';

export interface RuleCondition {
  attribute: ConditionAttribute;
  operator: ConditionOperator;
  /**
   * Với `in`: id hạng sao / phân khúc / mùa / khu vực / sự kiện,
   * hoặc thứ trong tuần "0".."6" (đêm của ngày đó).
   */
  values?: string[];
  /** Với `gte`/`lte`, hoặc cận dưới của `between`. */
  value?: number;
  /** Cận trên của `between`. */
  max?: number;
}

/** Giá trị có dấu: +15 (%), −8 (%), hoặc số tiền theo `currency` trên mỗi đơn vị. */
export interface RuleValue {
  mode: 'percent' | 'amount';
  amount: number;
  currency?: Currency;
}

interface RuleCore {
  id: Id;
  code: string;
  name: string;
  value: RuleValue;
  /** Áp lên loại dịch vụ. */
  serviceTypes: ServiceType[];
  conditions: RuleCondition[];
  validFrom: ISODate;
  validTo: ISODate;
  /** kind = 'foc': chính sách FOC mặc định khi ô giá không ghi. */
  focPolicy?: FocPolicy;
  /** kind = 'min_stay': số đêm tối thiểu. */
  minNights?: number;
  note?: string;
  createdBy: Id;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** Báo giá đang có dòng điều chỉnh từ một quy tắc (`GET /rules/:id/quotations`). */
export interface RuleQuotation {
  id: number;
  quotationNumber: string;
  versionNumber: number;
  /** Trạng thái BE: DRAFT, READY, SENT, UNDER_REVIEW, CONFIRMED, CANCELLED, ARCHIVED. */
  status: string;
  startDate: ISODate;
  endDate: ISODate;
  partnerName: string;
  /** Tên tour của báo giá (null nếu báo giá không gắn tour). */
  tourName: string | null;
  currencyCode: string;
  itemCount: number;
  /** Còn ít nhất một dòng đang bật quy tắc. */
  enabled: boolean;
  totalDelta: number | null;
}
export interface RuleQuotations {
  quotations: RuleQuotation[];
  /** Nháp của Sale khác: chỉ đếm, không lộ chi tiết. */
  hiddenDrafts: number;
  /** Báo giá đã huỷ / lưu trữ hoặc phiên bản cũ đã bị thay: chỉ đếm (vẫn là lý do không xoá được quy tắc). */
  inactive: number;
}

export interface PriceRule extends RuleCore {
  kind: RuleKind;
  status: RuleStatus;
}

/** Ngoại lệ NCC: ưu tiên hơn quy tắc chung cùng loại. */
export interface PriceException extends RuleCore {
  kind: RuleKind;
  status: RuleStatus;
  supplierId: Id;
  /** Căn cứ, vd "Phụ lục FUR-2026-07/PL02". */
  documentRef?: string;
}

/** Nhóm lý do từ chối quy tắc dùng chung. */
export type SharedRejectCategory = 'overlap' | 'margin_risk' | 'scope' | 'other';

export interface SharedRule extends RuleCore {
  kind: SharedRuleKind;
  status: SharedRuleStatus;
  proposedBy: Id;
  proposedAt?: ISODateTime;
  decidedBy?: Id;
  decidedAt?: ISODateTime;
  rejectCategory?: SharedRejectCategory;
  rejectReason?: string;
  approvalNote?: string;
  clonedFromId?: Id;
}

export type PriceRuleInput = Omit<PriceRule, 'id' | 'code' | 'createdBy' | 'createdAt' | 'updatedAt'>;
export type PriceExceptionInput = Omit<
  PriceException,
  'id' | 'code' | 'createdBy' | 'createdAt' | 'updatedAt'
>;
export type SharedRuleInput = Omit<
  SharedRule,
  'id' | 'code' | 'createdBy' | 'createdAt' | 'updatedAt' | 'status' | 'proposedBy'
>;

export interface RejectSharedInput {
  category: SharedRejectCategory;
  note: string;
}

export const RULE_KIND_LABELS: Record<SharedRuleKind, string> = {
  surcharge: 'Phụ thu',
  discount: 'Giảm giá',
  foc: 'FOC',
  markup: 'Markup',
  min_stay: 'Min-stay',
  margin_floor: 'Sàn lãi gộp',
};

export const CONDITION_ATTRIBUTE_LABELS: Record<ConditionAttribute, string> = {
  star_tier: 'Hạng sao',
  segment: 'Phân khúc',
  season: 'Mùa',
  region: 'Khu vực',
  weekday: 'Ngày trong tuần',
  group_size: 'Cỡ đoàn',
  nights: 'Số đêm',
  days_before: 'Số ngày đặt trước',
  event: 'Sự kiện',
};

export const CONDITION_OPERATOR_LABELS: Record<ConditionOperator, string> = {
  in: 'thuộc',
  gte: '≥',
  lte: '≤',
  between: 'trong khoảng',
};

/** Toán tử hợp lệ theo kiểu thuộc tính. */
export const CONDITION_OPERATORS: Record<ConditionAttribute, ConditionOperator[]> = {
  star_tier: ['in'],
  segment: ['in'],
  season: ['in'],
  region: ['in'],
  weekday: ['in'],
  group_size: ['gte', 'lte', 'between'],
  nights: ['gte', 'lte', 'between'],
  days_before: ['gte', 'lte', 'between'],
  event: ['in'],
};

/** Thuộc tính phạm vi (chip trong trình sửa): bỏ trống = Tất cả. */
export const SCOPE_ATTRIBUTES = ['star_tier', 'segment', 'season', 'region'] as const;
export type ScopeAttribute = (typeof SCOPE_ATTRIBUTES)[number];

/** Thuộc tính của dòng điều kiện (ConditionBuilder). */
export const BUILDER_ATTRIBUTES = ['weekday', 'group_size', 'nights', 'days_before', 'event'] as const;
export type BuilderAttribute = (typeof BUILDER_ATTRIBUTES)[number];

/** Đơn vị hiển thị sau số của điều kiện số. */
export const CONDITION_UNITS: Partial<Record<ConditionAttribute, string>> = {
  group_size: 'khách',
  nights: 'đêm',
  days_before: 'ngày',
};

export const SHARED_REJECT_LABELS: Record<SharedRejectCategory, string> = {
  overlap: 'Trùng quy tắc hoặc phụ thu mặc định của mùa',
  margin_risk: 'Ảnh hưởng sàn lãi gộp',
  scope: 'Phạm vi áp dụng chưa đúng',
  other: 'Khác',
};
