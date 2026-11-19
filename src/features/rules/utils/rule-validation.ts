import { isWithin } from '@/lib/dates';
import type { FocPolicy, Id, ISODate, ServiceType } from '@/types/common';
import type {
  ConditionAttribute,
  PriceException,
  RuleCondition,
  RuleStatus,
  RuleValue,
  SharedRuleKind,
} from '../services/rule.types';
import { singleVehicleRegion, VEHICLE_REGION_MESSAGE } from './vehicle-regions';

/** % hợp lệ cho quy tắc (EXPERIENCE › Trình sửa quy tắc nhập sai). */
export const RULE_PERCENT_MIN = -99;
export const RULE_PERCENT_MAX = 100;
export const PERCENT_RANGE_MESSAGE = 'Nhập % từ −99 đến 100';

export interface RuleDraft {
  name: string;
  kind?: SharedRuleKind;
  value: RuleValue;
  serviceTypes?: ServiceType[];
  conditions: RuleCondition[];
  validFrom: ISODate;
  validTo: ISODate;
  focPolicy?: FocPolicy;
  minNights?: number;
  /** Có = ngoại lệ nhà cung cấp: khu vực cố định theo NCC nên không bắt buộc vùng miền cho quy tắc xe. */
  supplierId?: Id;
}

const EMPTY_IN_MESSAGE: Partial<Record<ConditionAttribute, string>> = {
  star_tier: 'Chọn ít nhất một hạng sao',
  segment: 'Chọn ít nhất một phân khúc',
  season: 'Chọn ít nhất một mùa',
  region: 'Chọn ít nhất một khu vực',
  weekday: 'Chọn ít nhất một ngày trong tuần',
  event: 'Chọn ít nhất một sự kiện',
};

/** Lỗi của một dòng điều kiện; null = hợp lệ. */
export function conditionError(c: RuleCondition): string | null {
  if (c.operator === 'in') {
    return (c.values ?? []).length ? null : (EMPTY_IN_MESSAGE[c.attribute] ?? 'Chọn ít nhất một giá trị');
  }
  if (c.value === undefined || Number.isNaN(c.value)) return 'Nhập giá trị';
  if (c.value < 0) return 'Giá trị không được âm';
  if (c.operator === 'between' && (c.max === undefined || Number.isNaN(c.max) || c.max < c.value)) {
    return 'Khoảng không hợp lệ';
  }
  return null;
}

/** Trả danh sách lỗi theo trường (rỗng = hợp lệ). Dùng cả ở mock (chặn ghi) lẫn form. */
export function validateRule(draft: RuleDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.name.trim()) errors.name = 'Nhập tên quy tắc';
  const kind = draft.kind;
  const usesValue = kind === undefined || ['surcharge', 'discount', 'markup', 'margin_floor'].includes(kind);
  if (usesValue && draft.value.mode === 'percent') {
    if (draft.value.amount < RULE_PERCENT_MIN || draft.value.amount > RULE_PERCENT_MAX) {
      errors.value = PERCENT_RANGE_MESSAGE;
    }
  }
  if (usesValue && draft.value.mode === 'amount' && !draft.value.currency) errors.value = 'Chọn tiền tệ';
  if (kind === 'foc' && (!draft.focPolicy || draft.focPolicy.paid < 1 || draft.focPolicy.free < 1)) {
    errors.focPolicy = 'Nhập chính sách FOC, vd 15+1';
  }
  if (kind === 'min_stay' && (!draft.minNights || draft.minNights < 1)) {
    errors.minNights = 'Nhập số đêm tối thiểu (≥ 1)';
  }
  if (draft.serviceTypes && !draft.serviceTypes.length) errors.serviceTypes = 'Chọn ít nhất một loại dịch vụ';
  // Quy tắc xe (không phải ngoại lệ NCC) phải chọn đúng một vùng miền để áp đúng dòng báo giá.
  const vehicle = draft.serviceTypes?.length === 1 && draft.serviceTypes[0] === 'vehicle';
  if (vehicle && draft.supplierId === undefined) {
    const regions = draft.conditions.filter((c) => c.attribute === 'region');
    const values = regions.length === 1 ? (regions[0].values ?? []) : [];
    if (!singleVehicleRegion(values)) errors.region = VEHICLE_REGION_MESSAGE;
  }
  if (!draft.validFrom) errors.validFrom = 'Chọn ngày bắt đầu';
  if (!draft.validTo) errors.validTo = 'Chọn ngày kết thúc';
  else if (draft.validFrom && draft.validTo < draft.validFrom) {
    errors.validTo = 'Ngày kết thúc phải sau ngày bắt đầu';
  }
  draft.conditions.forEach((c, i) => {
    const error = conditionError(c);
    if (error) errors[`conditions.${i}`] = error;
  });
  return errors;
}

/** Trạng thái hiển thị của quy tắc/ngoại lệ: quá ngày hiệu lực → Hết hạn (Switch vô hiệu). */
export function ruleDisplayStatus(
  r: Pick<PriceException, 'status' | 'validFrom' | 'validTo'>,
  today: ISODate,
): RuleStatus | 'expired' {
  if (today > r.validTo) return 'expired';
  return r.status;
}

/** @deprecated Dùng ruleDisplayStatus (áp dụng cho cả quy tắc lẫn ngoại lệ). */
export const exceptionDisplayStatus = ruleDisplayStatus;

export function isRuleInEffect(
  rule: { status: RuleStatus; validFrom: ISODate; validTo: ISODate },
  date: ISODate,
): boolean {
  return rule.status === 'active' && isWithin(date, rule.validFrom, rule.validTo);
}
