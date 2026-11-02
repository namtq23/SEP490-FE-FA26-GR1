import { httpClient } from '@/lib/http-client';
import { toSheetRules, type ApiSheetRules } from '@/features/rules/services/sheet-rules.api';

export interface DirectTicketPrice {
  id: number;
  priceContractId: number | null;
  seasonId: number | null;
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
  priceContractId?: number | null;
  seasonId?: number | null;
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
  rules: async (input: {
    supplierId: number;
    priceContractId?: number;
    seasonId?: number;
    validFrom: string;
    validTo: string;
  }) => toSheetRules(await httpClient.get<ApiSheetRules>('/prices/attraction-prices/rules', input)),
  list: (supplierId: string) =>
    httpClient.get<DirectTicketPrice[]>('/prices/attraction-prices', { supplierId: Number(supplierId) }),
  save: (input: DirectTicketPriceInput) =>
    httpClient.post<DirectTicketPrice>('/prices/attraction-prices', input),
};
