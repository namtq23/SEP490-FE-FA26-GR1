import { httpClient } from '@/lib/http-client';
import type { RateEntry, RateQuery } from '@/features/rates/services/rate.types';
import type { ServiceType } from '@/types/common';
import { backendCategory } from './quotation-builder.adapter';

export interface ApiRepositoryPrice {
  id: number;
  supplierId: number;
  supplierName: string;
  serviceCategory: string;
  serviceName: string | null;
  currencyCode: string;
  netPrice: number | null;
  unitPrice: number;
  offerPrice: number | null;
  pricingUnit: string;
  validFrom: string;
  validTo: string;
  countryId: number | null;
  vehicleRegionId: number | null;
  marketSegmentId: number | null;
  seasonId: number | null;
  priceContractId: number | null;
  contractNumber: string | null;
  contractValidTo: string | null;
  singleSupplement: number | null;
  extraKmPrice: number | null;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
  /** Hạng sao KS (số sao + hạng tương đương), BE tự tính; null ở dịch vụ khác. */
  starTierId?: number | null;
  /** Suất ăn (chỉ nhà hàng): bữa · khách tối thiểu · nội dung menu. */
  menuMealType?: string | null;
  menuMinimumGuests?: number | null;
  menuContent?: string | null;
}
const serviceType = new Map(
  Object.entries(backendCategory).map(([type, category]) => [category, type as ServiceType]),
);

export async function quotationRepositoryPrices(
  query: RateQuery,
): Promise<(RateEntry & { pricingUnit: string })[]> {
  const rows: ApiRepositoryPrice[] = [];
  for (let page = 1; ; page++) {
    const response = await httpClient.get<{ data: ApiRepositoryPrice[]; meta: { totalPages: number } }>(
      '/prices/repository',
      {
        page,
        pageSize: 100,
        date: query.onlyValid === false ? undefined : query.useDate,
        marketSegmentId: query.segmentId,
        serviceCategory: query.serviceType ? backendCategory[query.serviceType] : undefined,
        supplierId: query.supplierId,
        administrativeAreaId: query.administrativeAreaId,
        search: query.search,
      },
    );
    // UC-D09: giá visa không thêm vào báo giá (visa xử lý ở bước đoàn khách).
    rows.push(...response.data.filter((r) => r.serviceCategory !== 'VISA'));
    if (page >= response.meta.totalPages) break;
  }
  return rows.map((r) => {
    const type = serviceType.get(r.serviceCategory);
    if (!type || (r.currencyCode !== 'USD' && r.currencyCode !== 'VND'))
      throw new Error('Kho giá trả về loại dịch vụ hoặc tiền tệ chưa được hỗ trợ.');
    return {
      pricingUnit: r.pricingUnit,
      cellId: String(r.id),
      sheetId: '',
      sheetVersion: 0,
      supplierId: String(r.supplierId),
      supplierName: r.supplierName,
      serviceItemId: String(r.id),
      serviceCode: String(r.id),
      serviceName: r.serviceName ?? '',
      serviceType: type,
      regionId: r.countryId ? String(r.countryId) : '',
      vehicleRegionId: r.vehicleRegionId ? String(r.vehicleRegionId) : undefined,
      starTierId: r.starTierId ? String(r.starTierId) : undefined,
      segmentId: r.marketSegmentId ? String(r.marketSegmentId) : 'all',
      seasonId: r.seasonId ? String(r.seasonId) : '',
      contractId: r.priceContractId ? String(r.priceContractId) : '',
      contractCode: r.contractNumber ?? '',
      contractValidTo: r.contractValidTo ?? '',
      currency: r.currencyCode,
      net: r.netPrice ?? r.unitPrice,
      commonPrice: r.unitPrice,
      offerPrice: r.offerPrice,
      singleSupplement: r.singleSupplement,
      extraKmPrice: r.extraKmPrice,
      focPolicy:
        r.focPaidQuantity && r.focFreeQuantity ? { paid: r.focPaidQuantity, free: r.focFreeQuantity } : null,
      validFrom: r.validFrom,
      validTo: r.validTo,
      ...(r.serviceCategory === 'DINING'
        ? {
            menu: {
              mealType: r.menuMealType ?? null,
              minimumGuests: r.menuMinimumGuests ?? null,
              content: r.menuContent ?? null,
            },
          }
        : {}),
      validity:
        query.useDate && query.useDate < r.validFrom
          ? 'upcoming'
          : query.useDate && query.useDate > r.validTo
            ? 'expired'
            : 'valid',
    };
  });
}
