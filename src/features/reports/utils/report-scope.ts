import type { ServiceType } from '@/types/common';
import type { Quotation } from '@/features/quotes/services/quotation.types';
import type { QuotationCalculation } from '@/features/quotes/utils/pricing.types';
import { COMPANY_SCOPE, type QuoteFigures, type QuoteScope } from './report-metrics';

/**
 * Phạm vi bộ phận (Quản lý): báo giá có ít nhất một dòng thuộc loại dịch vụ của bộ phận;
 * doanh thu & giá vốn = tổng chốt × tỷ trọng các dòng của bộ phận (tính lại bằng bộ tính báo giá),
 * nên cộng các bộ phận lại bằng đúng số toàn công ty.
 */
export function departmentScope(
  types: ServiceType[] | undefined,
  calculate: (q: Quotation) => QuotationCalculation,
): QuoteScope {
  if (!types) return COMPANY_SCOPE;
  const cache = new Map<string, QuoteFigures>();
  const figures = (q: Quotation): QuoteFigures => {
    const hit = cache.get(q.id);
    if (hit) return hit;
    const calc = calculate(q);
    const included = calc.items.filter((c) => c.included);
    const typeOf = new Map(q.items.map((i) => [i.id, i.serviceType]));
    const mine = included.filter((c) => types.includes(typeOf.get(c.itemId) ?? 'hotel'));
    const revenue = mine.reduce((s, c) => s + c.subtotalUsd, 0);
    const cost = mine.reduce(
      (s, c) =>
        s + c.subtotalCostUsd + c.adjustments.filter((a) => a.enabled).reduce((t, a) => t + a.totalUsd, 0),
      0,
    );
    const totalRevenue = calc.totals.totalRevenueUsd;
    const totalCost = calc.totals.totalCostUsd;
    const snapshot = COMPANY_SCOPE.figures(q);
    const result = {
      revenueUsd: totalRevenue > 0 ? snapshot.revenueUsd * (revenue / totalRevenue) : 0,
      costUsd: totalCost > 0 ? snapshot.costUsd * (cost / totalCost) : 0,
    };
    cache.set(q.id, result);
    return result;
  };
  return {
    includes: (q) => q.items.some((i) => types.includes(i.serviceType)),
    figures,
  };
}
