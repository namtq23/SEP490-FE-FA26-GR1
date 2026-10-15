import { formatMoney, formatPercent } from '@/lib/format';
import type { Quotation } from '../services/quotation.types';
import { nightsWithoutHotel } from './tour-options';
import { serviceDatesOf } from './item-calc';
import type {
  ItemCalc,
  OptionTotals,
  PricingContext,
  QuotationTotals,
  QuoteBlocker,
  QuoteWarning,
} from './pricing.types';
import { matchingRules, type RuleEvalContext } from './rule-matching';

interface WarningInput {
  quote: Quotation;
  ctx: PricingContext;
  evalCtx: RuleEvalContext;
  /** Chỉ các dòng thuộc phương án đang chọn. */
  calcs: ItemCalc[];
  totals: QuotationTotals;
  options: OptionTotals[];
  floorGap: number | null;
}

/** Cảnh báo (không chặn gửi) — quotation-calculation.md › Cảnh báo. */
export function collectWarnings({
  quote,
  ctx,
  evalCtx,
  calcs,
  totals,
  options,
  floorGap,
}: WarningInput): QuoteWarning[] {
  const warnings: QuoteWarning[] = [];

  if (floorGap !== null && ctx.marginFloorPct !== null) {
    warnings.push({
      code: 'margin_below_floor',
      message: `Lãi gộp ${formatPercent(totals.marginPct)} — dưới sàn ${formatPercent(ctx.marginFloorPct, 0)}`,
      detail: `cần +${formatMoney(floorGap, 'USD')}/pax`,
    });
  }

  for (const c of calcs) {
    for (const f of c.flags) {
      warnings.push({
        code: 'line_flag',
        message: f.label,
        detail: f.detail,
        itemId: c.itemId,
        dayNo: c.dayNo,
      });
    }
  }

  // Min-stay: tổng số đêm tại cùng NCC trong phương án đang chọn phải ≥ số đêm tối thiểu.
  const includedIds = new Set(calcs.map((c) => c.itemId));
  const hotelItems = quote.items.filter((i) => includedIds.has(i.id) && i.serviceType === 'hotel');
  const seen = new Set<string>();
  for (const item of hotelItems) {
    for (const date of serviceDatesOf(item, quote.departureDate)) {
      for (const rule of matchingRules(ctx.rules, item, date, evalCtx).filter((r) => r.kind === 'min_stay')) {
        const key = `${rule.id}:${item.supplierId ?? item.supplierName}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const nights = hotelItems
          .filter((i) => (i.supplierId ?? i.supplierName) === (item.supplierId ?? item.supplierName))
          .reduce((s, i) => s + Math.max(1, i.nights ?? 1), 0);
        if (nights < (rule.minNights ?? 0)) {
          warnings.push({
            code: 'min_stay',
            message: `${rule.name}: ${item.supplierName} chỉ ${nights} đêm`,
            itemId: item.id,
            dayNo: item.dayNo,
          });
        }
      }
    }
  }

  for (const o of options.filter((opt) => opt.missingDays.length > 0)) {
    warnings.push({
      code: 'option_incomplete',
      message: `Phương án ${o.code} thiếu khách sạn ở Ngày ${o.missingDays.join(', ')}`,
    });
  }

  // Đêm chưa có KS nào (mọi phương án) — không chặn: đêm trên tàu/du thuyền có thể không cần KS.
  const bare = nightsWithoutHotel(quote);
  if (bare.length > 0) {
    warnings.push({
      code: 'night_without_hotel',
      message: `Chưa có khách sạn cho đêm Ngày ${bare.join(', ')}`,
      detail: 'Thêm khách sạn, hoặc bỏ qua nếu đêm đó nghỉ trên tàu/du thuyền',
      dayNo: bare[0],
    });
  }
  return warnings;
}

/** Điều kiện chặn "Ghi nhận đã gửi". */
export function collectBlockers(
  quote: Quotation,
  totals: QuotationTotals,
  validOptionCount: number,
): QuoteBlocker[] {
  const blockers: QuoteBlocker[] = [];
  if (quote.pax <= 0) blockers.push({ code: 'no_pax', message: 'Số khách trả tiền phải lớn hơn 0' });
  if (quote.pax > 0 && totals.pricePerPaxUsd < totals.costPerPaxUsd) {
    blockers.push({ code: 'sell_below_cost_per_pax', message: 'Giá bán/pax thấp hơn giá vốn/pax' });
  }
  if (validOptionCount < 2) {
    blockers.push({
      code: 'hotel_options_lt_2',
      message: 'Cần ít nhất 2 phương án (khác nhau ít nhất 1 dòng)',
    });
  }
  return blockers;
}
