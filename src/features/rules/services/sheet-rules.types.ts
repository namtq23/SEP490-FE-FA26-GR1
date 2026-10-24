import type { Id, ISODate } from '@/types/common';
import type { PriceException, PriceRule, RuleCondition } from './rule.types';

/** Một quy tắc áp cho bảng giá (spec quy-tac-gia §6). */
export interface SheetRuleMatch {
  rule: PriceRule | PriceException;
  /** `supplier` = quy tắc riêng NCC/KS (ưu tiên), `general` = quy tắc chung. */
  source: 'supplier' | 'general';
  /** Phân khúc của bảng giá mà quy tắc tác động; rỗng = mọi phân khúc. */
  segmentIds: Id[];
  /** Điều kiện chỉ xét khi làm báo giá (thứ, cỡ đoàn, số đêm…) — hiển thị "Khi: …". */
  pendingConditions: RuleCondition[];
  /** Quy tắc chung bị quy tắc riêng NCC cùng loại thay thế. */
  overridden: boolean;
}

export interface SheetRules {
  /** Phân khúc có ít nhất một ô giá. */
  segmentIds: Id[];
  periodFrom: ISODate;
  periodTo: ISODate;
  rules: SheetRuleMatch[];
}
