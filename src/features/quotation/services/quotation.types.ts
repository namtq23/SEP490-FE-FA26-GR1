import type { Id, ListQuery, Paginated } from '@/types/common';

export type QuoteStatus = 'draft' | 'sent' | 'confirmed';
export type RateSource = 'contract' | 'offer' | 'estimated' | 'requested';

export interface HotelOption {
  id: Id;
  hotelName: string;
  area: string;
  star: 3 | 4 | 5;
  roomType: string;
  rooms: number;
  nights: number;
  netVndPerRoomNight: number;
  source: RateSource;
  validUntil?: string;
  note?: string;
}

export interface QuotationDraft {
  partnerName: string;
  tourName: string;
  market: string;
  itinerary: string;
  departureDate: string;
  returnDate: string;
  pax: number;
  exchangeRateVnd: number;
  otherCostVndPerPax: number;
  sellingUsdPerPax: number;
  hotelOptions: HotelOption[];
  selectedHotelId: Id;
  note: string;
}

export interface Quotation extends QuotationDraft {
  id: Id;
  code: string;
  status: QuoteStatus;
  updatedAt: string;
  sentAt?: string;
  confirmedAt?: string;
}

export interface QuotationQuery extends ListQuery {
  status?: QuoteStatus | 'all';
}

export interface QuotationService {
  list(query?: QuotationQuery): Promise<Paginated<Quotation>>;
  getById(id: Id): Promise<Quotation>;
  create(draft: QuotationDraft): Promise<Quotation>;
  update(id: Id, draft: QuotationDraft): Promise<Quotation>;
  changeStatus(id: Id, status: QuoteStatus): Promise<Quotation>;
}
