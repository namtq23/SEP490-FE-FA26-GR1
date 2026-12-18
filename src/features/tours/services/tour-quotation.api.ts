import { httpClient } from '@/lib/http-client';
import type { QuantityRows } from '../utils/quote-rows';
import type { BackendQuotationDetail } from '@/features/quotes/services/quotation-detail.api';
export interface TourQuoteInput {
  partnerAgentId: number;
  marketSegmentId: number;
  startDate: string;
  validUntil: string;
  payingGuestCount: number;
  focGuestCount: number;
  currencyCode: 'USD';
  markupPercent: number;
  singleRoomSupplement: number | null;
  isNoShopping: boolean;
  flightInfo: string;
  items: {
    tourItemId: number;
    quantity: number;
    unit: string;
    occurrenceCount: number;
    supplierFocQuantity: number;
    servicePriceId: number | null;
  }[];
}
export interface TourQuotationRef {
  id: number;
  quotationNumber: string;
  versionNumber: number;
  status: string;
  startDate: string;
}
/** UNIT_MISMATCH do FE tự suy ra: có giá nhưng đơn vị dòng không dùng được giá đó (BE sẽ để chờ giá). */
export type PricePreviewStatus = 'PRICED' | 'NO_LINK' | 'NO_PRICE' | 'MULTIPLE' | 'INCOMPLETE' | 'UNIT_MISMATCH';
/** Số lượng gợi ý theo đoàn (BE): phòng = ⌈người/2⌉, suất ăn/vé = số người, xe = loại ghế đủ chỗ. */
export interface QuantitySuggestion {
  /** null khi không gợi ý được (đơn vị lạ, chưa phân loại…) — FE tự dùng công thức địa phương. */
  quantity: number | null;
  reason: string;
  vehicle: { seats: number; neededSeats: number } | null;
}
export interface PricePreviewRow {
  tourItemId: number;
  dayNumber: number;
  date: string;
  status: PricePreviewStatus;
  /** Chỉ có khi UNIT_MISMATCH: đơn vị đang chọn ở dòng. */
  rowUnit?: string | null;
  price: {
    id: number;
    netPrice: number;
    currencyCode: string;
    pricingUnit: string;
    supplierName: string | null;
  } | null;
  /** null khi thiếu số khách hoặc không gợi ý được (đơn vị lạ, xe chưa có giá…). */
  suggestion: QuantitySuggestion | null;
}
/** Trạng thái form "Tạo báo giá cho đoàn" lưu làm nháp (server chỉ lưu, không diễn giải). */
export interface QuoteDraftPayload {
  partnerId?: number;
  startDate: string;
  paying: number | null;
  foc: number | null;
  segmentId: number | null;
  rows: QuantityRows;
  /** Các ô còn lại của form (tỷ giá, markup, hiệu lực…) theo `name`. */
  fields: Record<string, string | boolean>;
}
export interface QuoteDraft {
  tourId: number;
  payload: QuoteDraftPayload;
  updatedAt: string;
}
export interface QuoteDraftSummary extends QuoteDraft {
  tourCode: string;
  tourName: string;
  durationDays: number;
}
export const tourQuotationService = {
  draft: (id: string) => httpClient.get<QuoteDraft | null>(`/tours/${id}/quotation-draft`),
  saveDraft: (id: string, payload: QuoteDraftPayload) =>
    httpClient.put<QuoteDraft>(`/tours/${id}/quotation-draft`, { payload }),
  removeDraft: (id: string) => httpClient.delete<void>(`/tours/${id}/quotation-draft`),
  drafts: () => httpClient.get<QuoteDraftSummary[]>('/quotation-drafts'),
  /**
   * Chỉ đọc: dịch vụ nào sẽ tự có giá khi tạo báo giá với ngày đi + phân khúc này.
   * Truyền thêm số khách (trả tiền + FOC) để BE gợi ý số lượng theo đoàn.
   */
  preview: (
    id: string,
    startDate: string,
    marketSegmentId: number,
    payingGuestCount?: number,
    focGuestCount?: number,
  ) =>
    httpClient.get<PricePreviewRow[]>(`/tours/${id}/price-preview`, {
      startDate,
      marketSegmentId,
      ...(payingGuestCount !== undefined ? { payingGuestCount } : {}),
      ...(focGuestCount !== undefined ? { focGuestCount } : {}),
    }),
  create: (id: string, input: TourQuoteInput) =>
    httpClient.post<BackendQuotationDetail>(`/tours/${id}/quotations`, input),
  list: (id: string) => httpClient.get<TourQuotationRef[]>(`/tours/${id}/quotations`),
};
