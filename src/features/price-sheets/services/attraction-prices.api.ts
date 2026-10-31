import { httpClient } from '@/lib/http-client';

export interface DirectTicketPrice {
  id: number;
  ticketTypeId: number;
  unitPrice: number;
  netPrice: number;
  currencyCode: string;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  conditions: string | null;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
}
export interface DirectTicketPriceInput {
  supplierId: number;
  ticketTypeId: number;
  previousPriceId?: number;
  unitPrice: number;
  validFrom: string;
  validTo: string;
  conditions?: string;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
}
export const attractionPricesApi = {
  list: (supplierId: string) =>
    httpClient.get<DirectTicketPrice[]>('/prices/attraction-prices', { supplierId: Number(supplierId) }),
  save: (input: DirectTicketPriceInput) =>
    httpClient.post<DirectTicketPrice>('/prices/attraction-prices', input),
};
