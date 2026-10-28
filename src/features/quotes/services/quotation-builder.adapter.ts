import type { ServiceType } from '@/types/common';
import { addDays } from '@/lib/dates';
import type { BackendQuotationDetail } from './quotation-detail.api';
import type { OptionCode, Quotation, QuotationItem } from './quotation.types';
import type { ItemCalc, OptionTotals, QuotationCalculation, QuotationTotals } from '../utils/pricing.types';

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

/** Adapt server amounts to the SAME table/summary as the mock. Never run mock pricing. */
export function toApiBuilderModel(base: Quotation, raw: BackendQuotationDetail) {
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
        costUnitUsd: cost,
        adjustedCostUnitUsd: cost,
        markupPct,
        quotedUnitUsd: sell,
        extraKmCostUsd: 0,
        subtotalCostUsd: usd(item.costTotalAmount ?? 0),
        subtotalUsd: usd(item.totalAmount ?? 0),
        adjustments: [],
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
  const totals = (cost: number, sales: number, perPax: number): QuotationTotals => ({
    totalPersons: raw.payingGuestCount + raw.focGuestCount,
    baseCostUsd: usd(cost),
    adjustmentsUsd: 0,
    totalCostUsd: usd(cost),
    totalRevenueUsd: usd(sales),
    grossMarginUsd: usd(sales - cost),
    marginPct: sales > 0 ? ((sales - cost) / sales) * 100 : 0,
    pricePerPaxUsd: usd(perPax),
    costPerPaxUsd: raw.payingGuestCount > 0 ? usd(cost) / raw.payingGuestCount : 0,
    singleSupplementPerPaxUsd: usd(raw.singleRoomSupplement ?? 0),
  });
  const options: OptionTotals[] = raw.options.map((o) => ({
    ...totals(o.totalCostAmount, o.totalAmount, o.pricePerPerson),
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
    .map((dayNo) => {
      const stored = raw.itinerary?.find((d) => d.dayNumber === dayNo);
      return { dayNo, title: stored?.title ?? '', note: stored?.description ?? undefined };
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
  const calculation: QuotationCalculation = {
    items: calcs,
    totals: totals(raw.totalCostAmount, raw.totalAmount, raw.pricePerPerson),
    options,
    validOptionCount: options.length,
    appliedRules: [],
    warnings: [],
    blockers: [],
    canSend: raw.items.some((i) => i.isApplied),
    floorGapPerPaxUsd: null,
  };
  return { quote, calculation };
}
