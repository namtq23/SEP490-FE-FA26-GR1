import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import type { ApiQuotationHeaderPatch } from '../services/quotation-workspace.api';

/** Thông tin đoàn hiện tại ở dạng PATCH đầy đủ (như form "Sửa thông tin đoàn"), ghi đè phần thay đổi. */
export function headerPatchOf(
  d: BackendQuotationDetail,
  change: Partial<ApiQuotationHeaderPatch>,
): ApiQuotationHeaderPatch {
  return {
    startDate: d.startDate,
    endDate: d.endDate,
    payingGuestCount: d.payingGuestCount,
    focGuestCount: d.focGuestCount,
    exchangeRate: d.exchangeRate,
    markupPercent: d.markupPercent ?? 0,
    singleRoomSupplement: d.singleRoomSupplement,
    validUntil: d.validUntil,
    isNoShopping: d.isNoShopping,
    supplierFocToCustomer: d.supplierFocToCustomer ?? false,
    ...change,
  };
}
