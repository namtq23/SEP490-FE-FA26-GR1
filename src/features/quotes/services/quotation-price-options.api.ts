import { httpClient } from '@/lib/http-client';
/**
 * Một dòng Kho giá (`/prices/repository`). Sáu trường đầu luôn dùng để chọn giá;
 * các trường còn lại BE đã trả sẵn, dùng cho panel nguồn giá để sale đối chiếu
 * hiệu lực, hợp đồng, offer mà không phải rời màn báo giá.
 */
export interface QuotationPriceOption {
  id: number;
  serviceName: string | null;
  supplierName: string;
  currencyCode: string;
  netPrice: number;
  pricingUnit: string;
  supplierId?: number;
  roomTypeId?: number | null;
  vehicleRouteId?: number | null;
  vehicleTypeId?: number | null;
  menuPackageId?: number | null;
  ticketTypeId?: number | null;
  visaServiceId?: number | null;
  unitPrice?: number;
  offerPrice?: number | null;
  validFrom?: string;
  validTo?: string;
  conditions?: string | null;
  priceContractId?: number | null;
  contractAddendumId?: number | null;
  contractNumber?: string | null;
  contractValidTo?: string | null;
  singleSupplement?: number | null;
  focPaidQuantity?: number | null;
  focFreeQuantity?: number | null;
  extraKmPrice?: number | null;
  updatedAt?: string;
}
export async function supplierQuotationPrices(
  category: string,
  date: string,
  segmentId: number,
  supplierId: number,
) {
  const rows: QuotationPriceOption[] = [];
  for (let page = 1; ; page++) {
    const result = await httpClient.get<{ data: QuotationPriceOption[]; meta: { totalPages: number } }>(
      '/prices/repository',
      {
        serviceCategory: category,
        date,
        marketSegmentId: segmentId,
        supplierId,
        page,
        pageSize: 100,
      },
    );
    rows.push(...result.data);
    if (page >= result.meta.totalPages) return rows;
  }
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
