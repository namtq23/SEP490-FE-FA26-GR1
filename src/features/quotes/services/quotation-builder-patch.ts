import type { QuotationItemPatch } from './quotation.service';
import type { BackendQuotationDetail, BackendQuotationItem } from './quotation-detail.api';
import type { ApiQuotationItemInput } from './quotation-workspace.api';

/** Convert shared inline controls to backend quantity and selling-price semantics. */
export function toApiItemPatch(
  item: BackendQuotationItem,
  patch: QuotationItemPatch,
  quote: BackendQuotationDetail,
): Partial<ApiQuotationItemInput> {
  const next: Partial<ApiQuotationItemInput> = {};
  if (patch.note !== undefined) next.description = patch.note || null;
  if (patch.dayNo !== undefined) next.dayNumber = patch.dayNo;
  if (patch.nights !== undefined) next.occurrenceCount = patch.nights;
  const quantity = patch.rooms ?? patch.quantity ?? item.quantity;
  // focQty null = bỏ FOC nhập tay → theo ô giá / quy tắc FOC.
  if (patch.focQty === null) next.focMode = 'AUTO';
  const foc = patch.focQty == null ? item.supplierFocQuantity : patch.focQty;
  if (quantity !== item.quantity || foc !== item.supplierFocQuantity) {
    // Chỉ đổi số lượng trên dòng FOC tự động: giữ AUTO để BE tính lại FOC theo số mới.
    if (patch.focQty === undefined && item.focMode !== 'MANUAL') next.focMode = 'AUTO';
    next.quantity = quantity;
    next.supplierFocQuantity = foc;
    next.costQuantity =
      item.costQuantity === item.quantity - item.supplierFocQuantity
        ? Math.max(quantity - foc, 0)
        : item.costQuantity;
    next.saleQuantity =
      item.saleQuantity === item.quantity
        ? quantity
        : item.saleQuantity === item.quantity - item.supplierFocQuantity
          ? Math.max(quantity - foc, 0)
          : item.saleQuantity;
  }
  // Nhập markup / giá bán = giá bán MANUAL. Để trống cả hai = về giá theo quy tắc (AUTO).
  if (typeof patch.markupPct === 'number')
    next.unitPrice = Number((item.costUnitPrice * (1 + patch.markupPct / 100)).toFixed(6));
  else if (typeof patch.quotedUnitUsd === 'number') {
    const factor =
      quote.currencyCode === 'USD' ? 1 : quote.exchangeRateBaseCurrency === 'USD' ? quote.exchangeRate : NaN;
    if (!Number.isFinite(factor)) throw new Error('Thiếu tỷ giá USD.');
    next.unitPrice = patch.quotedUnitUsd / factor;
  } else if (patch.markupPct === null || patch.quotedUnitUsd === null) next.salePriceMode = 'AUTO';
  return next;
}
