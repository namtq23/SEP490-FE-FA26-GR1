import { dateOf } from '@/lib/dates';
import { ceil2, round2, toUsd } from '@/lib/money';
import type { Id } from '@/types/common';
import type { Quotation } from '../services/quotation.types';
import { isValidOption, optionNames, planOptions } from './tour-options';
import { computeItem } from './item-calc';
import type {
  AppliedRuleSummary,
  ItemCalc,
  OptionTotals,
  PricingContext,
  QuotationCalculation,
  QuotationTotals,
} from './pricing.types';
import { collectBlockers, collectWarnings } from './quote-checks';
import type { RuleEvalContext } from './rule-matching';

/**
 * Bộ tính báo giá — đúng quotation-calculation.md:
 *  subtotal_cost = (quantity − foc_qty) × cost_unit_usd ; subtotal = (quantity − foc_qty) × quoted_unit_usd
 *  total_cost = Σ subtotal_cost + Σ dòng điều chỉnh đang bật ; total_revenue = Σ subtotal
 *  gross = revenue − cost ; margin% = gross / revenue ; giá bán/pax = revenue / pax
 *  phụ thu phòng đơn/pax = Σ phụ thu phòng đơn các đêm (USD) × (1 + markup%) — hiển thị riêng.
 * Hàm thuần: không đọc store, không đổi đầu vào.
 */

export function emptyTotals(totalPersons = 0): QuotationTotals {
  return {
    totalPersons,
    baseCostUsd: 0,
    adjustmentsUsd: 0,
    totalCostUsd: 0,
    totalRevenueUsd: 0,
    grossMarginUsd: 0,
    marginPct: 0,
    pricePerPaxUsd: 0,
    costPerPaxUsd: 0,
    singleSupplementPerPaxUsd: 0,
  };
}

/** Tổng cho một tập dòng được tính (phương án đang xét). */
export function sumTotals(calcs: ItemCalc[], quote: Quotation): QuotationTotals {
  const totalPersons = quote.pax + quote.groupFoc;
  const baseCostUsd = round2(calcs.reduce((s, c) => s + c.subtotalCostUsd, 0));
  const adjustmentsUsd = round2(
    calcs.reduce((s, c) => s + c.adjustments.filter((a) => a.enabled).reduce((t, a) => t + a.totalUsd, 0), 0),
  );
  const totalCostUsd = round2(baseCostUsd + adjustmentsUsd);
  const totalRevenueUsd = round2(calcs.reduce((s, c) => s + c.subtotalUsd, 0));
  const grossMarginUsd = round2(totalRevenueUsd - totalCostUsd);

  const ids = new Set(calcs.map((c) => c.itemId));
  const singleSupplementUsd = quote.items
    .filter((i) => ids.has(i.id) && i.serviceType === 'hotel' && i.snapshot.singleSupplement)
    .reduce((s, i) => {
      const perNight = round2(
        toUsd(i.snapshot.singleSupplement ?? 0, i.snapshot.currency, quote.exchangeRate),
      );
      return s + perNight * Math.max(1, i.nights ?? 1);
    }, 0);

  return {
    totalPersons,
    baseCostUsd,
    adjustmentsUsd,
    totalCostUsd,
    totalRevenueUsd,
    grossMarginUsd,
    marginPct: totalRevenueUsd > 0 ? (grossMarginUsd / totalRevenueUsd) * 100 : 0,
    pricePerPaxUsd: quote.pax > 0 ? round2(totalRevenueUsd / quote.pax) : 0,
    costPerPaxUsd: quote.pax > 0 ? round2(totalCostUsd / quote.pax) : 0,
    singleSupplementPerPaxUsd: round2(singleSupplementUsd * (1 + quote.markupPct / 100)),
  };
}

/** % lãi trên vốn = lãi gộp ÷ tổng vốn × 100 (markup thực tế của cả báo giá); 0 khi chưa có vốn. */
export function profitOnCostPct(totals: QuotationTotals): number {
  return totals.totalCostUsd > 0 ? (totals.grossMarginUsd / totals.totalCostUsd) * 100 : 0;
}

/** US$/pax cần thêm để đạt sàn lãi gộp; null nếu đã đạt hoặc không có sàn. */
export function floorGapPerPax(totals: QuotationTotals, pax: number, floorPct: number | null): number | null {
  if (floorPct === null || pax <= 0 || totals.totalRevenueUsd <= 0) return null;
  if (totals.marginPct >= floorPct) return null;
  const requiredRevenue = totals.totalCostUsd / (1 - floorPct / 100);
  return ceil2((requiredRevenue - totals.totalRevenueUsd) / pax);
}

function summarizeRules(calcs: ItemCalc[], ctx: PricingContext): AppliedRuleSummary[] {
  const map = new Map<Id, AppliedRuleSummary>();
  for (const c of calcs) {
    for (const a of c.adjustments) {
      const s = map.get(a.ruleId) ?? {
        ruleId: a.ruleId,
        ruleName: a.ruleName,
        kind: a.kind,
        source: a.source,
        lineCount: 0,
        totalUsd: 0,
        enabled: true,
      };
      s.lineCount += 1;
      s.totalUsd = round2(s.totalUsd + (a.enabled ? a.totalUsd : 0));
      s.enabled = s.enabled && a.enabled;
      map.set(a.ruleId, s);
    }
    if (c.focFromRuleId) {
      const rule = ctx.rules.find((r) => r.id === c.focFromRuleId);
      if (rule) {
        const s = map.get(rule.id) ?? {
          ruleId: rule.id,
          ruleName: rule.name,
          kind: rule.kind,
          source: rule.source,
          lineCount: 0,
          totalUsd: 0,
          enabled: true,
        };
        s.lineCount += 1;
        s.totalUsd = round2(s.totalUsd - c.focQty * c.costUnitUsd);
        map.set(rule.id, s);
      }
    }
  }
  return [...map.values()];
}

export function computeQuotation(quote: Quotation, ctx: PricingContext): QuotationCalculation {
  const evalCtx: RuleEvalContext = {
    segmentId: quote.segmentId,
    totalPersons: quote.pax + quote.groupFoc,
    bookingDate: ctx.bookingDate ?? dateOf(quote.createdAt),
    seasons: ctx.seasons,
    nights: quote.nights,
  };
  const calcs = quote.items.map((item) => computeItem(item, quote, ctx.rules, evalCtx));
  const byId = new Map(calcs.map((c) => [c.itemId, c]));

  const plans = planOptions(quote);
  const names = optionNames(quote);
  const options: OptionTotals[] = plans.map((plan) => {
    const included = plan.itemIds.map((id) => byId.get(id)).filter((c): c is ItemCalc => !!c);
    return {
      ...sumTotals(included, quote),
      code: plan.code,
      name: names.get(plan.code),
      complete: plan.missingDays.length === 0,
      hasOwnHotel: plan.ownCount > 0,
      valid: isValidOption(plan),
      missingDays: plan.missingDays,
    };
  });

  const selectedPlan = plans.find((p) => p.code === quote.selectedOption) ?? plans[0];
  const includedIds = new Set(selectedPlan?.itemIds ?? []);
  calcs.forEach((c) => (c.included = includedIds.has(c.itemId)));
  const includedCalcs = calcs.filter((c) => c.included);

  const totals = sumTotals(includedCalcs, quote);
  const validOptionCount = plans.filter(isValidOption).length;
  const floorGap = floorGapPerPax(totals, quote.pax, ctx.marginFloorPct);
  const warnings = collectWarnings({ quote, ctx, evalCtx, calcs: includedCalcs, totals, options, floorGap });
  const blockers = collectBlockers(quote, totals, validOptionCount);

  return {
    items: calcs,
    totals,
    options,
    validOptionCount,
    appliedRules: summarizeRules(includedCalcs, ctx),
    warnings,
    blockers,
    canSend: blockers.length === 0,
    floorGapPerPaxUsd: floorGap,
  };
}
