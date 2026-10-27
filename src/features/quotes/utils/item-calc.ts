import { addDays } from '@/lib/dates';
import { formatDate, weekdayLabel } from '@/lib/format';
import { round2, toUsd } from '@/lib/money';
import { weekdayOf } from '@/lib/dates';
import type { ISODate } from '@/types/common';
import type { Quotation, QuotationItem } from '../services/quotation.types';
import { computeFocQty } from './foc';
import { lineFlags } from './line-flags';
import type { AdjustmentLine, ItemCalc, PricingRule } from './pricing.types';
import { matchingRules, pickByPriority, type RuleEvalContext } from './rule-matching';

/** Ngày sử dụng của một ngày lịch trình. */
export function serviceDateOf(departureDate: ISODate, dayNo: number): ISODate {
  return addDays(departureDate, dayNo - 1);
}

/** cost_unit_usd = NET của ô quy USD theo tỷ giá báo giá (làm tròn cent). */
export function costUnitUsd(item: QuotationItem, exchangeRate: number): number {
  return round2(toUsd(item.snapshot.net, item.snapshot.currency, exchangeRate));
}

/** Các ngày sử dụng của dòng: khách sạn trải theo số đêm, dịch vụ khác một ngày. */
export function serviceDatesOf(item: QuotationItem, departureDate: ISODate): ISODate[] {
  const first = serviceDateOf(departureDate, item.dayNo);
  const nights = item.serviceType === 'hotel' ? Math.max(1, item.nights ?? 1) : 1;
  return Array.from({ length: nights }, (_, i) => addDays(first, i));
}

function describeDates(dates: ISODate[], isHotel: boolean): string {
  return dates
    .map((d) => `${isHotel ? 'đêm ' : ''}${weekdayLabel(weekdayOf(d))} ${formatDate(d).slice(0, 5)}`)
    .join(', ');
}

function deltaPerUnit(rule: PricingRule, costUnit: number, exchangeRate: number): number {
  const magnitude = Math.abs(rule.value.amount);
  const sign = rule.kind === 'discount' ? -1 : rule.kind === 'surcharge' ? 1 : Math.sign(rule.value.amount);
  if (rule.value.mode === 'percent') return (sign * costUnit * magnitude) / 100;
  return sign * toUsd(magnitude, rule.value.currency ?? 'VND', exchangeRate);
}

/** Tính một dòng báo giá: FOC, markup, điều chỉnh quy tắc, thành tiền, cờ. */
export function computeItem(
  item: QuotationItem,
  quote: Quotation,
  rules: PricingRule[],
  evalCtx: RuleEvalContext,
): ItemCalc {
  const rate = quote.exchangeRate;
  const dates = serviceDatesOf(item, quote.departureDate);
  const isHotel = item.serviceType === 'hotel';
  const decision = (ruleId: string) =>
    quote.ruleDecisions.find((d) => d.itemId === item.id && d.ruleId === ruleId);
  const isOn = (ruleId: string) => decision(ruleId)?.enabled !== false;

  const perDate = dates.map((date) => ({ date, rules: matchingRules(rules, item, date, evalCtx) }));
  const allMatched = [...new Map(perDate.flatMap((p) => p.rules).map((r) => [r.id, r])).values()];

  // FOC NCC: theo ô giá; ô không ghi thì theo quy tắc FOC (nếu không bị bỏ áp).
  const focRule = pickByPriority(allMatched.filter((r) => r.kind === 'foc' && r.focPolicy));
  const useRuleFoc = !item.snapshot.focPolicy && !!focRule && isOn(focRule.id);
  const policy = item.snapshot.focPolicy ?? (useRuleFoc ? focRule?.focPolicy : null);
  const focQty = Math.min(item.quantity, item.focQty ?? computeFocQty(item.quantity, policy));
  const chargeableQty = Math.max(0, item.quantity - focQty);

  // Markup: quy tắc markup khớp (không bị bỏ áp) thay markup mặc định của báo giá.
  const markupRule = pickByPriority(allMatched.filter((r) => r.kind === 'markup' && isOn(r.id)));
  const markupPct = item.markupPct ?? (markupRule ? markupRule.value.amount : quote.markupPct);

  const costUnit = costUnitUsd(item, rate);

  // Dòng điều chỉnh (phụ thu / giảm giá) — gộp theo quy tắc trên các ngày khớp.
  const adjustments: AdjustmentLine[] = [];
  for (const rule of allMatched.filter((r) => r.kind === 'surcharge' || r.kind === 'discount')) {
    const hitDates = perDate.filter((p) => p.rules.some((r) => r.id === rule.id)).map((p) => p.date);
    const units = (chargeableQty * hitDates.length) / dates.length;
    const delta = deltaPerUnit(rule, costUnit, rate);
    const d = decision(rule.id);
    adjustments.push({
      ruleId: rule.id,
      ruleName: rule.name,
      kind: rule.kind,
      source: rule.source,
      basis: describeDates(hitDates, isHotel),
      unitBeforeUsd: costUnit,
      unitAfterUsd: round2(costUnit + delta),
      units,
      totalUsd: round2(delta * units),
      enabled: d?.enabled !== false,
      disabledReason: d?.enabled === false ? d.reason : undefined,
    });
  }
  const enabledAdj = adjustments.filter((a) => a.enabled);
  const adjustedCostUnitUsd =
    chargeableQty > 0
      ? round2(costUnit + enabledAdj.reduce((s, a) => s + a.totalUsd, 0) / chargeableQty)
      : costUnit;
  // Giá bán mặc định = giá vốn/đv (đã gồm điều chỉnh đang bật) × (1 + markup%); Sale sửa được từng dòng.
  const quotedUnitUsd = item.quotedUnitUsd ?? round2(adjustedCostUnitUsd * (1 + markupPct / 100));

  const kmPrice = item.snapshot.extraKmPrice ?? 0;
  const extraKmCostUsd =
    item.serviceType === 'vehicle' && item.extraKm
      ? round2(item.extraKm * toUsd(kmPrice, item.snapshot.currency, rate))
      : 0;
  const extraKmRevenueUsd = round2(extraKmCostUsd * (1 + markupPct / 100));

  const calc: ItemCalc = {
    itemId: item.id,
    dayNo: item.dayNo,
    useDate: dates[0],
    quantity: item.quantity,
    focQty,
    chargeableQty,
    costUnitUsd: costUnit,
    adjustedCostUnitUsd,
    markupPct,
    quotedUnitUsd,
    extraKmCostUsd,
    subtotalCostUsd: round2(chargeableQty * costUnit + extraKmCostUsd),
    subtotalUsd: round2(chargeableQty * quotedUnitUsd + extraKmRevenueUsd),
    adjustments,
    flags: [],
    included: false,
    option: item.option ?? 'A',
    focFromRuleId: useRuleFoc && focQty > 0 ? focRule?.id : undefined,
  };
  calc.flags = lineFlags(item, calc, quote.segmentId, dates[dates.length - 1]);
  return calc;
}
