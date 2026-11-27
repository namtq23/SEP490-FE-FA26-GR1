import type { ServiceType } from '@/types/common';
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { singleSupplementIncluded, singleSupplementOfOption } from '../utils/single-supplement';
import type { BackendQuotationDetail } from './quotation-detail.api';
import type { QuotationPricing } from './quotation-pricing.api';
import type { OptionCode, Quotation, QuotationDay, QuotationItem } from './quotation.types';
import type {
  AdjustmentLine,
  AppliedRuleSummary,
  ItemCalc,
  OptionTotals,
  QuotationCalculation,
  QuotationTotals,
} from '../utils/pricing.types';

const categories: Record<string, ServiceType> = {
  ACCOMMODATION: 'hotel',
  TRANSPORT: 'vehicle',
  DINING: 'restaurant',
  ATTRACTION: 'attraction',
  VISA: 'visa',
};
export const backendCategory: Record<ServiceType, string> = {
  hotel: 'ACCOMMODATION',
  vehicle: 'TRANSPORT',
  restaurant: 'DINING',
  attraction: 'ATTRACTION',
  visa: 'VISA',
};
function optionCode(value: string): OptionCode {
  if (value === 'A' || value === 'B' || value === 'C') return value;
  throw new Error(`Phương án ${value} chưa nằm trong bộ phương án A/B/C của giao diện.`);
}

/** Dòng điều chỉnh của BE → dòng điều chỉnh của bảng dùng chung (chỉ phụ thu / giảm giá có số). */
function adjustmentLines(
  pricing: QuotationPricing | null | undefined,
  itemId: number,
  usd: (v: number) => number,
  isHotel: boolean,
): AdjustmentLine[] {
  const line = pricing?.items.find((i) => i.itemId === itemId);
  if (!line) return [];
  const before = usd(line.baseCostUnitPrice);
  return line.adjustments
    .filter((a) => (a.kind === 'SURCHARGE' || a.kind === 'DISCOUNT') && a.unitDelta !== null)
    .map((a) => ({
      ruleId: String(a.ruleId),
      ruleName: a.ruleName,
      kind: a.kind === 'SURCHARGE' ? 'surcharge' : 'discount',
      source: a.source === 'SUPPLIER' ? 'exception' : 'rule',
      basis: a.serviceDates.map((d) => `${isHotel ? 'đêm ' : ''}${formatDate(d).slice(0, 5)}`).join(', '),
      unitBeforeUsd: before,
      unitAfterUsd: Math.round((before + usd(a.unitDelta!)) * 100) / 100,
      units: line.costQuantity * a.hitOccurrences,
      totalUsd: usd(a.totalDelta ?? 0),
      enabled: a.isEnabled,
      disabledReason: a.disabledReason ?? undefined,
    }));
}

/**
 * Adapt server amounts to the SAME table/summary as the mock. Never run mock pricing.
 * `pricing` (GET /quotations/:id/pricing) bổ sung dòng điều chỉnh theo quy tắc và sàn lãi.
 */
export function toApiBuilderModel(
  base: Quotation,
  raw: BackendQuotationDetail,
  pricing?: QuotationPricing | null,
) {
  const usd = (value: number) =>
    raw.currencyCode === 'USD'
      ? value
      : raw.exchangeRateBaseCurrency === 'USD'
        ? value * raw.exchangeRate
        : (() => {
            throw new Error('Thiếu tỷ giá quy đổi USD.');
          })();
  const selected = raw.options.find((o) => o.isSelected);
  const selectedCode = selected ? optionCode(selected.code) : 'A';
  const quoteItems: QuotationItem[] = [];
  const calcs: ItemCalc[] = [];
  for (const item of raw.items) {
    const type = categories[item.serviceCategory ?? ''];
    if (!type)
      throw new Error(
        `Dịch vụ “${item.name}” chưa có loại dịch vụ. Cần bổ sung từ lịch trình hoặc giá nguồn.`,
      );
    const memberships = raw.options.filter((o) => o.itemIds.includes(item.id));
    const shared = memberships.length === raw.options.length;
    // A row shared by a subset of options is displayed in each option, but counted only once.
    const displayOptions = shared || memberships.length === 0 ? [undefined] : memberships;
    for (const option of displayOptions) {
      const code = option ? optionCode(option.code) : undefined;
      const id = displayOptions.length > 1 ? `${item.id}@${code}` : String(item.id);
      const cost = usd(item.costUnitPrice),
        sell = usd(item.unitPrice);
      const dayNo = item.dayNumber ?? 0;
      const adjustments = adjustmentLines(pricing, item.id, usd, type === 'hotel');
      // Bảng dùng chung cộng riêng dòng điều chỉnh đang bật vào tổng vốn (như mock), còn thành tiền vốn
      // của BE đã gồm điều chỉnh → tách phần gốc ra để không cộng hai lần.
      const adjustedTotal = adjustments.filter((a) => a.enabled).reduce((t, a) => t + a.totalUsd, 0);
      const markupPct = cost > 0 ? (sell / cost - 1) * 100 : 0;
      const included =
        item.isApplied &&
        (raw.options.length === 0 || !!selected?.itemIds.includes(item.id)) &&
        (!option || option.id === selected?.id);
      quoteItems.push({
        id,
        apiItemId: item.id,
        apiOccurrenceCount: item.occurrenceCount,
        dayNo,
        sortOrder: item.itemOrder,
        serviceType: type,
        source:
          item.priceSource === 'REPOSITORY'
            ? 'repository'
            : item.priceSource === 'REQUESTED'
              ? 'pending_supplier'
              : 'estimate',
        serviceName: item.name,
        supplierName: item.supplierName ?? '',
        supplierId: item.supplierId ? String(item.supplierId) : undefined,
        quantity: item.quantity,
        rooms: type === 'hotel' ? item.quantity : undefined,
        nights: type === 'hotel' ? item.occurrenceCount : undefined,
        focQty: item.supplierFocQuantity,
        markupPct,
        quotedUnitUsd: sell,
        option: code,
        slotId: option ? `api-${dayNo}-${type}` : `api-common-${id}`,
        note: item.description ?? undefined,
        alternatives: item.alternatives?.length ? item.alternatives : undefined,
        snapshot: {
          currency: 'USD',
          net: cost,
          singleSupplement: null,
          focPolicy: null,
          extraKmPrice: null,
          capturedAt: raw.createdAt,
          validFrom: item.validFrom ?? undefined,
          validTo: item.validTo ?? undefined,
          contractCode: item.contractNumber ?? undefined,
          contractValidTo: item.contractValidTo ?? undefined,
        },
      });
      calcs.push({
        itemId: id,
        dayNo,
        useDate: dayNo > 0 ? addDays(raw.startDate, dayNo - 1) : '',
        quantity: item.quantity,
        focQty: item.supplierFocQuantity,
        chargeableQty: item.costQuantity,
        costUnitUsd: usd(item.baseCostUnitPrice ?? item.costUnitPrice),
        adjustedCostUnitUsd: cost,
        markupPct,
        quotedUnitUsd: sell,
        extraKmCostUsd: 0,
        subtotalCostUsd: usd(item.costTotalAmount ?? 0) - adjustedTotal,
        subtotalUsd: usd(item.totalAmount ?? 0),
        ...(type === 'hotel' && ((item.singleRoomCount ?? 0) > 0 || item.singleSupplementOverride != null)
          ? {
              singleSupplement: {
                rooms: item.singleRoomCount ?? 0,
                nights: item.occurrenceCount,
                unitUsd: usd(item.singleSupplementPrice ?? 0),
                totalUsd: usd(item.singleSupplementTotal ?? 0),
                manual: item.singleSupplementOverride != null,
              },
            }
          : {}),
        adjustments,
        flags:
          item.priceSource === 'REPOSITORY'
            ? []
            : [
                {
                  code: item.priceSource === 'REQUESTED' ? 'pending_supplier' : 'estimate',
                  tone: 'warning',
                  label: item.priceSource === 'REQUESTED' ? 'Đang hỏi giá NCC' : 'Giá ước tính',
                },
              ],
        included,
        option: code ?? selectedCode,
      });
    }
  }
  // Phụ thu phòng đơn: bản E1-06 cộng từ chính các dòng của phương án (kể cả số nhập tay) — mỗi phương án số
  // riêng; tổng chung ưu tiên số /pricing. Bản gửi trước 0045 dùng số trên header.
  const included = singleSupplementIncluded(raw);
  const supplementOf = (code?: string) =>
    included
      ? singleSupplementOfOption(raw, code)
      : (pricing?.singleSupplement?.effective ?? raw.singleRoomSupplement ?? 0);
  // Tổng chung (khớp BE): chưa có phương án → mọi dòng; có phương án nhưng chưa chọn → 0.
  const selectedSupplement = () => {
    if (!raw.options.length) return supplementOf();
    const selected = raw.options.find((o) => o.isSelected);
    return selected ? supplementOf(selected.code) : 0;
  };
  const totals = (cost: number, sales: number, perPax: number, supplement: number): QuotationTotals => ({
    totalPersons: raw.payingGuestCount + raw.focGuestCount,
    baseCostUsd: usd(cost),
    adjustmentsUsd: 0,
    totalCostUsd: usd(cost),
    totalRevenueUsd: usd(sales),
    grossMarginUsd: usd(sales - cost),
    marginPct: sales > 0 ? ((sales - cost) / sales) * 100 : 0,
    pricePerPaxUsd: usd(perPax),
    costPerPaxUsd: raw.payingGuestCount > 0 ? usd(cost) / raw.payingGuestCount : 0,
    singleSupplementPerPaxUsd: usd(supplement),
  });
  const options: OptionTotals[] = raw.options.map((o) => ({
    ...totals(o.totalCostAmount, o.totalAmount, o.pricePerPerson, supplementOf(o.code)),
    code: optionCode(o.code),
    name: o.name,
    complete: true,
    hasOwnHotel: true,
    valid: true,
    missingDays: [],
  }));
  const dayNumbers = new Set([
    ...Array.from({ length: base.days }, (_, i) => i + 1),
    ...(raw.itinerary ?? []).map((d) => d.dayNumber),
    ...quoteItems.filter((i) => i.dayNo > 0).map((i) => i.dayNo),
  ]);
  const days = [...dayNumbers]
    .sort((a, b) => a - b)
    .map((dayNo): QuotationDay => {
      const stored = raw.itinerary?.find((d) => d.dayNumber === dayNo);
      return {
        dayNo,
        title: stored?.title ?? '',
        note: stored?.description ?? undefined,
        areaId: stored?.administrativeAreaId ?? undefined,
        areaName: stored?.areaName ?? undefined,
        nights: stored?.nights,
      };
    });
  if (quoteItems.some((i) => i.dayNo === 0))
    days.push({ dayNo: 0, title: 'Chưa phân ngày', note: undefined });
  const quote: Quotation = {
    ...base,
    itinerary: days,
    items: quoteItems,
    selectedOption: selectedCode,
    options: raw.options.map((o) => ({ code: optionCode(o.code), name: o.name })),
  };
  const floorGap = pricing?.warnings.find((w) => w.code === 'BELOW_MARGIN_FLOOR')?.data?.gapPerPerson;
  const calculation: QuotationCalculation = {
    items: calcs,
    totals: totals(
      raw.totalCostAmount,
      raw.totalAmount,
      raw.pricePerPerson,
      included ? (pricing?.singleSupplement?.effective ?? selectedSupplement()) : supplementOf(),
    ),
    options,
    validOptionCount: options.length,
    appliedRules: (pricing?.rules ?? [])
      .filter((r) => r.kind === 'SURCHARGE' || r.kind === 'DISCOUNT')
      .map((r): AppliedRuleSummary => ({
        ruleId: String(r.ruleId),
        ruleName: r.ruleName,
        kind: r.kind === 'SURCHARGE' ? 'surcharge' : 'discount',
        source: 'rule',
        lineCount: r.itemIds.length,
        totalUsd: usd(r.totalDelta),
        enabled: r.state !== 'OFF',
      })),
    warnings: [],
    blockers: [],
    canSend: raw.items.some((i) => i.isApplied),
    floorGapPerPaxUsd: floorGap === null || floorGap === undefined ? null : usd(floorGap),
  };
  if (pricing) {
    calculation.totals.adjustmentsUsd = usd(pricing.totals.adjustmentAmount);
    calculation.totals.baseCostUsd = usd(pricing.totals.baseCostAmount);
  }
  return { quote, calculation };
}
