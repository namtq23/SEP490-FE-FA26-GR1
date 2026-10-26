import type { ServiceType } from '@/types/common';
import type { PriceException, PriceRule } from '../../services/rule.types';
import { exceptionDisplayStatus } from '../../utils/rule-validation';

/** Mặc định lọc Khách sạn: đợt này quy tắc giá chỉ làm cho lưu trú (spec quy-tac-gia §1). */
export const RULE_FILTER_DEFAULTS = { q: '', type: 'hotel', kind: 'all', status: 'all' };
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
      const status = 'supplierId' in r ? exceptionDisplayStatus(r, today) : r.status;
      return (
        (!q || r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)) &&
        (f.type === 'all' || r.serviceTypes.includes(f.type as ServiceType)) &&
        (f.kind === 'all' || r.kind === f.kind) &&
        (f.status === 'all' || status === f.status)
      );
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}
