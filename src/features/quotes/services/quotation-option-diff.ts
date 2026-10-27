import type { BackendQuotationDetail } from './quotation-detail.api';
import type { Quotation, OptionCode } from './quotation.types';
import type { QuotationCalculation } from '../utils/pricing.types';
import type { DiffCell, DiffRow, OptionDiff } from '../utils/option-diff';
import { groupSlots } from '../utils/tour-options';

/** Comparison follows explicit memberships; it never applies the mock's fallback-to-A rules. */
export function storedOptionDiff(
  quote: Quotation,
  calc: QuotationCalculation,
  detail: BackendQuotationDetail,
): OptionDiff {
  const codes = quote.options.map((o) => o.code);
  const calcs = new Map(calc.items.map((i) => [i.itemId, i]));
  const signature = (cell: DiffCell | undefined) =>
    cell?.items
      .map((i) => i.apiItemId)
      .sort()
      .join(',') ?? '';
  const rows: DiffRow[] = [...groupSlots(quote.items)].map(([key, members]) => {
    const cells: Record<OptionCode, DiffCell | undefined> = { A: undefined, B: undefined, C: undefined };
    for (const code of codes) {
      const option = detail.options.find((o) => o.code === code)!;
      const seen = new Set<number>();
      const items = members.filter((i) => {
        const id = i.apiItemId!;
        if (seen.has(id) || !option.itemIds.includes(id) || !detail.items.find((r) => r.id === id)?.isApplied)
          return false;
        seen.add(id);
        return true;
      });
      cells[code] = {
        items,
        costUsd: items.reduce((s, i) => s + (calcs.get(i.id)?.subtotalCostUsd ?? 0), 0),
        revenueUsd: items.reduce((s, i) => s + (calcs.get(i.id)?.subtotalUsd ?? 0), 0),
        shared: false,
      };
    }
    for (const code of codes)
      if (cells[code]) cells[code]!.shared = code !== 'A' && signature(cells[code]) === signature(cells.A);
    return {
      key,
      dayNo: members[0].dayNo,
      serviceType: members[0].serviceType,
      cells,
      differs: codes.some((c) => signature(cells[c]) !== signature(cells[codes[0]])),
    };
  });
  return {
    codes,
    diffCount: rows.filter((r) => r.differs).length,
    days: quote.itinerary.map((d) => ({ dayNo: d.dayNo, rows: rows.filter((r) => r.dayNo === d.dayNo) })),
  };
}
