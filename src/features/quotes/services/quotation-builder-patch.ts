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
  const foc = patch.focQty === undefined ? item.supplierFocQuantity : (patch.focQty ?? 0);
  if (quantity !== item.quantity || foc !== item.supplierFocQuantity) {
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
  if (patch.markupPct !== undefined)
    next.unitPrice = Number(
      (item.costUnitPrice * (1 + (patch.markupPct ?? quote.markupPercent ?? 0) / 100)).toFixed(6),
    );
  else if (patch.quotedUnitUsd !== undefined) {
    const factor =
      quote.currencyCode === 'USD' ? 1 : quote.exchangeRateBaseCurrency === 'USD' ? quote.exchangeRate : NaN;
    if (!Number.isFinite(factor)) throw new Error('Thiếu tỷ giá USD.');
    next.unitPrice = patch.quotedUnitUsd === null ? item.unitPrice : patch.quotedUnitUsd / factor;
  }
  return next;
}
