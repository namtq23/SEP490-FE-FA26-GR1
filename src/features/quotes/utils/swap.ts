import { round2 } from '@/lib/money';
import type { Id, ISODateTime } from '@/types/common';
import type {
  CostSnapshot,
  OptionCode,
  Quotation,
  QuotationItem,
  RateChoice,
} from '../services/quotation.types';
import { computeQuotation } from './pricing';
import type { PricingContext, QuotationTotals } from './pricing.types';
import { optionItemIds, optionOf } from './tour-options';

/**
 * Đổi lựa chọn tại chỗ (CAP-21): thay ô giá của một dòng bằng ô khác cùng loại. Dòng mới lấy
 * snapshot mới, giá bán theo markup (bỏ giá Sale sửa tay của dòng cũ), FOC NCC theo ô mới.
 * Giữ ngày, số lượng, số phòng/đêm, phương án và nhóm lựa chọn. Hàm thuần.
 */
export function snapshotOf(choice: RateChoice, capturedAt: ISODateTime): CostSnapshot {
  return {
    currency: choice.currency,
    net: choice.net,
    singleSupplement: choice.singleSupplement,
    focPolicy: choice.focPolicy,
    extraKmPrice: choice.extraKmPrice,
    validFrom: choice.validFrom,
    validTo: choice.validTo,
    contractCode: choice.contractCode,
    contractValidTo: choice.contractValidTo,
    segmentId: choice.segmentId,
    seasonId: choice.seasonId,
    sheetVersion: choice.sheetVersion,
    capturedAt,
  };
}

export function replaceWithChoice(
  item: QuotationItem,
  choice: RateChoice,
  capturedAt: ISODateTime,
): QuotationItem {
  return {
    ...item,
    serviceType: choice.serviceType,
    source: 'repository',
    sourceCellId: choice.cellId,
    sheetId: choice.sheetId,
    supplierId: choice.supplierId,
    serviceItemId: choice.serviceItemId,
    supplierName: choice.supplierName,
    serviceName: choice.serviceName,
    serviceNameEn: choice.serviceNameEn,
    serviceNameZh: choice.serviceNameZh,
    starTierId: choice.starTierId,
    regionId: choice.regionId,
    vehicleRegionId: choice.vehicleRegionId,
    snapshot: snapshotOf(choice, capturedAt),
    extraKm: choice.serviceType === 'vehicle' ? item.extraKm : undefined,
    focQty: null,
    quotedUnitUsd: null,
  };
}

/** Báo giá sau khi đổi một dòng (quyết định bỏ áp quy tắc của dòng cũ bị xoá). */
export function swapItem(
  quote: Quotation,
  itemId: Id,
  choice: RateChoice,
  capturedAt: ISODateTime,
): Quotation {
  return {
    ...quote,
    items: quote.items.map((i) => (i.id === itemId ? replaceWithChoice(i, choice, capturedAt) : i)),
    ruleDecisions: quote.ruleDecisions.filter((d) => d.itemId !== itemId),
  };
}

/** Phương án mà dòng ảnh hưởng: phương án đang chọn nếu dòng thuộc tổng, không thì phương án của dòng. */
export function lineOption(quote: Quotation, itemId: Id): OptionCode {
  if (optionItemIds(quote, quote.selectedOption).has(itemId)) return quote.selectedOption;
  const item = quote.items.find((i) => i.id === itemId);
  return item ? optionOf(item) : quote.selectedOption;
}

/** Lựa chọn "cùng họ" xếp trước: xe cùng NCC và cùng tuyến, dịch vụ khác cùng NCC. */
export function isSameFamily(item: QuotationItem, choice: RateChoice): boolean {
  if (item.supplierId !== choice.supplierId) return false;
  return item.serviceType !== 'vehicle' || item.serviceName === choice.serviceName;
}

export interface SwapDelta {
  choice: RateChoice;
  sameFamily: boolean;
  totals: QuotationTotals;
  /** Δ tổng vốn (USD). */
  costDeltaUsd: number;
  /** Δ giá bán/pax (USD). */
  perPaxDeltaUsd: number;
  marginPct: number;
  belowFloor: boolean;
}

export interface SwapPreview {
  option: OptionCode;
  base: QuotationTotals;
  rows: SwapDelta[];
}

/** Báo giá dùng để xem trước: đã đổi dòng và chọn đúng phương án mà dòng ảnh hưởng. */
export function previewQuote(quote: Quotation, itemId: Id, choice: RateChoice, at: ISODateTime): Quotation {
  return { ...swapItem(quote, itemId, choice, at), selectedOption: lineOption(quote, itemId) };
}

/** Δ vốn, Δ giá/pax và lãi % sau đổi cho từng lựa chọn (bỏ ô đang dùng). */
export function swapDeltas(
  quote: Quotation,
  ctx: PricingContext,
  itemId: Id,
  choices: RateChoice[],
  at: ISODateTime,
): SwapPreview {
  const option = lineOption(quote, itemId);
  const item = quote.items.find((i) => i.id === itemId);
  const base = computeQuotation({ ...quote, selectedOption: option }, ctx).totals;
  const floor = ctx.marginFloorPct;
  const rows = choices
    .filter((c) => c.cellId !== item?.sourceCellId)
    .map((choice): SwapDelta => {
      const totals = computeQuotation(previewQuote(quote, itemId, choice, at), ctx).totals;
      return {
        choice,
        sameFamily: item ? isSameFamily(item, choice) : false,
        totals,
        costDeltaUsd: round2(totals.totalCostUsd - base.totalCostUsd),
        perPaxDeltaUsd: round2(totals.pricePerPaxUsd - base.pricePerPaxUsd),
        marginPct: totals.marginPct,
        belowFloor: floor !== null && totals.totalRevenueUsd > 0 && totals.marginPct < floor,
      };
    })
    .sort(
      (a, b) =>
        Number(b.sameFamily) - Number(a.sameFamily) ||
        a.costDeltaUsd - b.costDeltaUsd ||
        a.choice.supplierName.localeCompare(b.choice.supplierName, 'vi'),
    );
  return { option, base, rows };
}
