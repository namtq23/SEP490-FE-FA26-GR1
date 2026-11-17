import { httpClient } from '@/lib/http-client';
export interface QuotationPriceOption {
  id: number;
  serviceName: string | null;
  supplierName: string;
  currencyCode: string;
  netPrice: number;
  pricingUnit: string;
}
export function quotationPriceOptions(category: string, date: string, segmentId: number, search: string) {
  return httpClient.get<{ data: QuotationPriceOption[] }>('/prices/repository', {
    serviceCategory: category,
    date,
    marketSegmentId: segmentId,
    search,
    pageSize: 30,
  });
}
