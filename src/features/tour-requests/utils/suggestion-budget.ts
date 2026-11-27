import { formatMoney, formatNumber } from '@/lib/format';
import type { Currency } from '@/types/common';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';

export const money = (value: number, currency: string) =>
  currency === 'USD' || currency === 'VND'
    ? formatMoney(value, currency as Currency)
    : `${formatNumber(value, 2)} ${currency}`;

/**
 * So giá/khách ước tính với ngân sách/khách theo đúng dấu `budgetGap` (giá − ngân sách):
 * `under` = thấp hơn hoặc bằng ngân sách, `over` = cao hơn. Khi còn dòng thiếu giá thì giá thật chỉ cao hơn,
 * nên "cao hơn" vẫn chắc chắn còn "≤" thì chưa chắc → xếp `unknown`. Không có ngân sách / khác tiền tệ → `unknown`.
 */
export type BudgetSide = 'under' | 'over' | 'unknown';
export type BudgetFilter = 'all' | BudgetSide;
export type SuggestionSort = 'score' | 'price-asc' | 'price-desc';

export function budgetSide(c: SuggestionCandidate): BudgetSide {
  const e = c.estimate;
  if (!e || e.budgetGap === null) return 'unknown';
  if (e.budgetGap > 0) return 'over';
  return e.missingPriceCount > 0 ? 'unknown' : 'under';
}

export function countBySide(list: SuggestionCandidate[]): Record<BudgetFilter, number> {
  const out: Record<BudgetFilter, number> = { all: list.length, under: 0, over: 0, unknown: 0 };
  for (const c of list) out[budgetSide(c)] += 1;
  return out;
}

/** Lọc theo phía ngân sách rồi sắp; chuyến chưa có giá luôn xuống cuối khi sắp theo giá. */
export function arrangeSuggestions(
  list: SuggestionCandidate[],
  filter: BudgetFilter,
  sort: SuggestionSort,
): SuggestionCandidate[] {
  const kept = filter === 'all' ? [...list] : list.filter((c) => budgetSide(c) === filter);
  if (sort === 'score') return kept.sort((a, b) => a.rank - b.rank);
  const dir = sort === 'price-asc' ? 1 : -1;
  return kept.sort((a, b) => {
    const pa = a.estimate?.pricePerPerson;
    const pb = b.estimate?.pricePerPerson;
    if (pa === undefined || pb === undefined) return (pa === undefined ? 1 : 0) - (pb === undefined ? 1 : 0);
    return (pa - pb) * dir || a.rank - b.rank;
  });
}
