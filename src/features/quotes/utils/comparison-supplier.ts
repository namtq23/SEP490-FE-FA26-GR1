import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../services/quotation-detail.api';
import type { SupplierSelection } from '../components/api-view/QuotationSupplierPicker';
import { inlineItemPatch, type InlineDraft } from './comparison-inline';

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * E1-07 / #128: đối chiếu giá cũ – giá mới trước khi lưu đổi NCC.
 * So trên giá vốn gốc / đơn vị (trước quy tắc giá) và thành tiền vốn = đơn giá × SL tính vốn × số lần,
 * giữ nguyên số lượng, FOC và số lần của dòng.
 */
export function supplierChangeDiff(item: Item, newUnitCost: number) {
  const oldUnitCost = item.baseCostUnitPrice ?? item.costUnitPrice;
  const factor = item.costQuantity * item.occurrenceCount;
  const oldLineCost = round2(oldUnitCost * factor);
  const newLineCost = round2(newUnitCost * factor);
  return {
    oldUnitCost,
    newUnitCost,
    unitDiff: round2(newUnitCost - oldUnitCost),
    costQuantity: item.costQuantity,
    occurrenceCount: item.occurrenceCount,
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
