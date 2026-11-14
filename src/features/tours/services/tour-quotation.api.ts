import { httpClient } from '@/lib/http-client';
import type { BackendQuotationDetail } from '@/features/quotes/services/quotation-detail.api';
export interface TourQuoteInput {
  partnerAgentId: number;
  marketSegmentId: number;
  startDate: string;
  validUntil: string;
  payingGuestCount: number;
  focGuestCount: number;
  currencyCode: 'USD';
  exchangeRate: number;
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
export type PricePreviewStatus = 'PRICED' | 'NO_LINK' | 'NO_PRICE' | 'MULTIPLE' | 'INCOMPLETE';
export interface PricePreviewRow {
  tourItemId: number;
  dayNumber: number;
  date: string;
  status: PricePreviewStatus;
  price: {
    id: number;
    netPrice: number;
    currencyCode: string;
    pricingUnit: string;
    supplierName: string | null;
  } | null;
}
export const tourQuotationService = {
  /** Chỉ đọc: dịch vụ nào sẽ tự có giá khi tạo báo giá với ngày đi + phân khúc này. */
  preview: (id: string, startDate: string, marketSegmentId: number) =>
    httpClient.get<PricePreviewRow[]>(`/tours/${id}/price-preview`, { startDate, marketSegmentId }),
  create: (id: string, input: TourQuoteInput) =>
    httpClient.post<BackendQuotationDetail>(`/tours/${id}/quotations`, input),
  list: (id: string) => httpClient.get<TourQuotationRef[]>(`/tours/${id}/quotations`),
};
