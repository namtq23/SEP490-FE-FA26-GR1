import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../services/quotation-detail.api';
import type { SupplierSelection } from '../components/api-view/QuotationSupplierPicker';
import { inlineItemPatch, type InlineDraft } from './comparison-inline';

const round2 = (value: number) => Math.round(value * 100) / 100;

export interface CostBasis {
  costQuantity: number;
  occurrenceCount: number;
}

/** SL tính vốn và số lần theo các ô chưa lưu của hàng so sánh (cùng quy tắc với inlineItemPatch). */
export function draftCostBasis(item: Item, draft: InlineDraft): CostBasis {
  const num = (raw: string | undefined, fallback: number) => {
    const value = raw === undefined || !raw.trim() ? NaN : Number(raw);
    return Number.isFinite(value) ? value : fallback;
  };
  const quantity = num(draft.quantity, item.quantity);
  const foc = num(draft.supplierFocQuantity, item.supplierFocQuantity);
  const derived =
    draft.quantity !== undefined || draft.supplierFocQuantity !== undefined
      ? quantity - foc
      : item.costQuantity;
  return {
    costQuantity: num(draft.costQuantity, derived),
    occurrenceCount: num(draft.occurrenceCount, item.occurrenceCount),
  };
}

/**
 * E1-07 / #128: đối chiếu giá cũ – giá mới trước khi lưu đổi NCC.
 * So trên giá vốn / đơn vị và thành tiền vốn = đơn giá × SL tính vốn × số lần, dùng SL/số lần đang nhập.
 * Giá mới là giá gốc (trước quy tắc); dòng cũ không lưu giá gốc mà có quy tắc khớp thì giá cũ là giá
 * sau quy tắc → `oldIncludesRules` để giao diện ghi rõ, tránh so khác loại mà không báo.
 */
export function supplierChangeDiff(item: Item, newUnitCost: number, basis?: CostBasis) {
  const oldUnitCost = item.baseCostUnitPrice ?? item.costUnitPrice;
  const oldIncludesRules = item.baseCostUnitPrice == null && (item.adjustmentCount ?? 0) > 0;
  const costQuantity = basis?.costQuantity ?? item.costQuantity;
  const occurrenceCount = basis?.occurrenceCount ?? item.occurrenceCount;
  const factor = costQuantity * occurrenceCount;
  const oldLineCost = round2(oldUnitCost * factor);
  const newLineCost = round2(newUnitCost * factor);
  return {
    oldUnitCost,
    oldIncludesRules,
    newUnitCost,
    unitDiff: round2(newUnitCost - oldUnitCost),
    costQuantity,
    occurrenceCount,
    oldLineCost,
    newLineCost,
    lineDiff: round2(newLineCost - oldLineCost),
  };
}

export function supplierChangePatch(
  detail: Detail,
  item: Item,
  draft: InlineDraft,
  selection: SupplierSelection | null,
  cost: string,
  sale: string,
  unit: string,
) {
  if (!selection || !item.dayNumber || !item.serviceCategory)
    throw Error('Chọn đầy đủ NCC, dịch vụ và nguồn giá trước khi lưu.');
  if (selection.resource.category !== item.serviceCategory)
    throw Error('Loại dịch vụ NCC không khớp dòng đang sửa.');
  if (
    !cost.trim() ||
    !sale.trim() ||
    !Number.isFinite(Number(cost)) ||
    !Number.isFinite(Number(sale)) ||
    Number(cost) < 0 ||
    Number(sale) < 0
  )
    throw Error('Nhập đầy đủ giá vốn và giá bán hợp lệ cho NCC mới.');
  if (!unit.trim() || unit.trim().length > 50) throw Error('Nhập đơn vị tính hợp lệ cho dịch vụ mới.');
  const price = selection.price;
  const conversion =
    price?.currencyCode === detail.currencyCode
      ? 1
      : price?.currencyCode === detail.exchangeRateBaseCurrency && detail.exchangeRate > 0
        ? 1 / detail.exchangeRate
        : price
          ? null
          : 1;
  if (conversion === null) throw Error('Không quy đổi được tiền tệ của giá NCC này.');
  return {
    ...inlineItemPatch(item, draft, detail.currencyCode),
    resource: selection.resource,
    dayNumber: item.dayNumber,
    serviceCategory: item.serviceCategory,
    name: selection.name,
    servicePriceId: price?.id ?? null,
    priceSource: price ? ('REPOSITORY' as const) : ('ESTIMATE' as const),
    unit: price?.pricingUnit ?? unit.trim(),
    sourceUnitPrice: price?.netPrice ?? Number(cost),
    sourceCurrencyCode: price?.currencyCode ?? detail.currencyCode,
    conversionRate: conversion,
    baseCostUnitPrice: price ? Math.round(price.netPrice * conversion * 1e6) / 1e6 : Number(cost),
    unitPrice: Number(sale),
  };
}
