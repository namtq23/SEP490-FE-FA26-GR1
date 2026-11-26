import type { BackendQuotationDetail } from '../services/quotation-detail.api';

/**
 * Tiền bán đã giảm cho khách nhờ tuỳ chọn "FOC NCC giảm giá bán" (migration BE 0042):
 * Σ (SL − SL tính bán) × số lần × giá bán, trên các dòng đang cộng vào tổng của phương án đang chọn.
 * Tuỳ chọn tắt → 0 (lợi ích FOC NCC ở lại làm lãi, không đổi tiền bán).
 */
export function supplierFocBenefit(detail: BackendQuotationDetail): number {
  if (!detail.supplierFocToCustomer) return 0;
  const selected = detail.options.find((o) => o.isSelected);
  const total = detail.items
    .filter((i) => i.isApplied && (!selected || selected.itemIds.includes(i.id)))
    .reduce((sum, i) => sum + Math.max(i.quantity - i.saleQuantity, 0) * i.occurrenceCount * i.unitPrice, 0);
  return Math.round(total * 100) / 100;
}
