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
export const tourQuotationService = {
  create: (id: string, input: TourQuoteInput) =>
    httpClient.post<BackendQuotationDetail>(`/tours/${id}/quotations`, input),
  list: (id: string) => httpClient.get<TourQuotationRef[]>(`/tours/${id}/quotations`),
};
