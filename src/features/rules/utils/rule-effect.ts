import type { Currency } from '@/types/common';
import type { RuleKind, RuleValue } from '../services/rule.types';

export interface RuleEffect {
  before: number;
  after: number;
}

/** VND làm tròn tới 1.000 ₫, USD tới cent (spec quy-tac-gia §7.2). */
const round = (n: number, currency: Currency) =>
  currency === 'VND' ? Math.round(n / 1000) * 1000 : Math.round(n * 100) / 100;

/**
 * "Ảnh hưởng: giá cũ → giá mới" của một quy tắc lên giá chung của ô đang chọn.
 * Chỉ phụ thu / giảm giá đổi giá phòng; FOC, min-stay, markup không có dòng này (null).
 * Số tiền khác tiền tệ với bảng giá thì không quy đổi (null). Giá không âm.
 */
export function ruleEffect(
  rule: { kind: RuleKind; value: RuleValue },
  price: number | null | undefined,
  currency: Currency,
): RuleEffect | null {
  if (price == null || (rule.kind !== 'surcharge' && rule.kind !== 'discount')) return null;
  const { mode, amount } = rule.value;
  if (mode === 'amount' && (rule.value.currency ?? 'VND') !== currency) return null;
  // price × (100 + %) / 100 thay vì price × (1 + %/100): tránh 750.000 × 1,15 = 862.499,99… làm tròn sai.
  const raw = mode === 'percent' ? (price * (100 + amount)) / 100 : price + amount;
  return { before: price, after: Math.max(0, round(raw, currency)) };
}
