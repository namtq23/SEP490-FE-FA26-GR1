import type { ServiceType } from '@/types/common';
import type { PriceException, PriceRule } from '../../services/rule.types';
import { ruleDisplayStatus } from '../../utils/rule-validation';

/** Mặc định hiện mọi loại dịch vụ: quy tắc giá đã áp cho cả lưu trú, nhà hàng, cảnh điểm và xe. */
export const RULE_FILTER_DEFAULTS = { q: '', type: 'all', kind: 'all', status: 'all' };
export type RuleFilterValues = typeof RULE_FILTER_DEFAULTS;

/** Lọc quy tắc/ngoại lệ theo tên, mã, loại dịch vụ, loại quy tắc, trạng thái hiển thị (Hết hạn tính theo hôm nay). */
export function filterRules<T extends PriceRule | PriceException>(
  rows: T[] | undefined,
  f: RuleFilterValues,
  today: string,
): T[] | undefined {
  const q = f.q.trim().toLowerCase();
  return rows
    ?.filter((r) => {
      const status = ruleDisplayStatus(r, today);
      return (
        (!q || r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)) &&
        (f.type === 'all' || r.serviceTypes.includes(f.type as ServiceType)) &&
        (f.kind === 'all' || r.kind === f.kind) &&
        (f.status === 'all' || status === f.status)
      );
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}
