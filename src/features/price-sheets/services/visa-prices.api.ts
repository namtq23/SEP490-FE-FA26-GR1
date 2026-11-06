import { httpClient } from '@/lib/http-client';

export type VisaPricingUnit = 'PERSON' | 'GROUP';

export interface DirectVisaPrice {
  id: number;
  priceContractId: number | null;
  seasonId: number | null;
  visaServiceId: number;
  unitPrice: number;
  netPrice: number;
  currencyCode: string;
  pricingUnit: string;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  conditions: string | null;
}

export interface DirectVisaPriceItem {
  visaServiceId: number;
  previousPriceId?: number;
  priceContractId?: number | null;
  seasonId?: number | null;
  unitPrice: number;
  pricingUnit: VisaPricingUnit;
  validFrom: string;
  validTo: string;
  conditions?: string;
}

/** `/prices/visa-prices` của BE: giá visa USD áp mọi thị trường, lưu thẳng vào Kho giá. */
export const visaPricesApi = {
  list: (supplierId: string) =>
    httpClient.get<DirectVisaPrice[]>('/prices/visa-prices', { supplierId: Number(supplierId) }),
  /** Nhập cả bảng một lần: tất cả hoặc không dòng nào. */
  saveMany: (input: { supplierId: number; items: DirectVisaPriceItem[] }) =>
    httpClient.post<DirectVisaPrice[]>('/prices/visa-prices/bulk', input),
};
