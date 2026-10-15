import { round2 } from '@/lib/money';
import type { Id, ServiceType } from '@/types/common';
import type { OptionCode, Quotation, QuotationItem } from '../services/quotation.types';
import type { ItemCalc, OptionTotals, QuotationCalculation } from './pricing.types';
import { groupSlots, optionCodes, optionOf, slotItemsFor } from './tour-options';

/** So sánh phương án (CAP-22): cột = phương án, dòng = ngày → nhóm lựa chọn (dịch vụ). */
export interface DiffCell {
  items: QuotationItem[];
  costUsd: number;
  revenueUsd: number;
  /** Phương án không có lựa chọn riêng ở nhóm này → dùng dòng A. */
  shared: boolean;
}

export interface DiffRow {
  key: string;
  dayNo: number;
  serviceType: ServiceType;
  cells: Record<OptionCode, DiffCell | undefined>;
  /** Các phương án dùng dòng khác nhau. */
  differs: boolean;
}

export interface DiffDay {
  dayNo: number;
  rows: DiffRow[];
}

export interface OptionDiff {
  codes: OptionCode[];
  days: DiffDay[];
  diffCount: number;
}

function cellOf(members: QuotationItem[], code: OptionCode, calcs: Map<Id, ItemCalc>): DiffCell {
  const items = slotItemsFor(members, code);
  const used = items.map((i) => calcs.get(i.id)).filter((c): c is ItemCalc => !!c);
  return {
    items,
    costUsd: round2(
      used.reduce(
        (s, c) =>
          s + c.subtotalCostUsd + c.adjustments.filter((a) => a.enabled).reduce((t, a) => t + a.totalUsd, 0),
        0,
      ),
    ),
    revenueUsd: round2(used.reduce((s, c) => s + c.subtotalUsd, 0)),
    shared: code !== 'A' && items.length > 0 && items.every((i) => optionOf(i) === 'A'),
  };
}

const sameIds = (a: QuotationItem[], b: QuotationItem[]) =>
  a.length === b.length && a.every((x, k) => x.id === b[k]?.id);

export function buildOptionDiff(quote: Quotation, calc: QuotationCalculation): OptionDiff {
  const codes = optionCodes(quote);
  const calcs = new Map(calc.items.map((c) => [c.itemId, c]));
  const rows: DiffRow[] = [...groupSlots(quote.items)].map(([key, members]) => {
    const cells = {} as Record<OptionCode, DiffCell | undefined>;
    codes.forEach((code) => (cells[code] = cellOf(members, code, calcs)));
    const first = cells[codes[0]]?.items ?? [];
    return {
      key,
      dayNo: Math.min(...members.map((m) => m.dayNo)),
      serviceType: members[0].serviceType,
      cells,
      differs: codes.some((code) => !sameIds(cells[code]?.items ?? [], first)),
    };
  });
  const order = (r: DiffRow) => (r.serviceType === 'hotel' ? 1 : 0);
  const sortKey = new Map(quote.items.map((i) => [i.id, i.sortOrder]));
  const minSort = (r: DiffRow) =>
    Math.min(...codes.flatMap((c) => r.cells[c]?.items.map((i) => sortKey.get(i.id) ?? 0) ?? []));
  const days = quote.itinerary.map((d) => ({
    dayNo: d.dayNo,
    rows: rows
      .filter((r) => r.dayNo === d.dayNo)
      .sort((a, b) => order(a) - order(b) || minSort(a) - minSort(b)),
  }));
  return { codes, days, diffCount: rows.filter((r) => r.differs).length };
}

export interface BestOptions {
  /** Lãi gộp % cao nhất. */
  margin?: OptionCode;
  /** Giá bán/pax thấp nhất. */
  price?: OptionCode;
}

/** Đánh dấu phương án tốt nhất về lãi/giá — chỉ xét phương án đủ KS mọi đêm, cần ≥2 phương án. */
export function bestOptions(options: OptionTotals[]): BestOptions {
  const pool = options.filter((o) => o.complete && o.totalRevenueUsd > 0);
  if (pool.length < 2) return {};
  const margin = [...pool].sort((a, b) => b.marginPct - a.marginPct)[0];
  const price = [...pool].sort((a, b) => a.pricePerPaxUsd - b.pricePerPaxUsd)[0];
  return { margin: margin?.code, price: price?.code };
}
