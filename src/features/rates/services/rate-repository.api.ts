import { httpClient } from '@/lib/http-client';
import { today } from '@/lib/clock';
import { toServiceCategory, toServiceType, type ServiceCategory } from '@/lib/service-category';
import type { Paginated } from '@/types/common';
import { rateValidity } from '../utils/rate-validity';
import type { RateEntry, RateQuery } from './rate.types';

export interface RepositoryPrice {
  id: number;
  supplierId: number;
  supplierName: string;
  serviceCategory: ServiceCategory;
  serviceName: string | null;
  roomTypeId: number | null;
  vehicleRouteId: number | null;
  visaServiceId: number | null;
  menuPackageId: number | null;
  ticketTypeId: number | null;
  priceContractId: number | null;
  seasonId: number | null;
  marketSegmentId: number | null;
  countryId: number | null;
  /** Vùng miền NCC (chỉ dịch vụ vận chuyển). */
  vehicleRegionId: number | null;
  contractNumber: string | null;
  contractValidTo: string | null;
  currencyCode: string;
  unitPrice: number;
  offerPrice: number | null;
  netPrice: number | null;
  singleSupplement: number | null;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
  extraKmPrice: number | null;
  validFrom: string;
  validTo: string;
  /** Hạng sao KS khớp theo số sao + hạng tương đương (chỉ dòng lưu trú). */
  starTierId: number | null;
}

export function toRateEntry(row: RepositoryPrice, useDate: string, segmentId?: string): RateEntry {
  if (row.currencyCode !== 'USD' && row.currencyCode !== 'VND')
    throw new Error('Loại tiền chưa được hỗ trợ trong Kho giá');
  const serviceType = toServiceType(row.serviceCategory);
  const itemId = {
    hotel: row.roomTypeId,
    vehicle: row.vehicleRouteId,
    visa: row.visaServiceId,
    restaurant: row.menuPackageId,
    attraction: row.ticketTypeId,
  }[serviceType];
  if (itemId == null) throw new Error('Giá thiếu mã dịch vụ');
  return {
    cellId: String(row.id),
    sheetId: '',
    sheetVersion: 0,
    supplierId: String(row.supplierId),
    supplierName: row.supplierName,
    serviceItemId: serviceType + ':' + itemId,
    serviceCode: '',
    serviceName: row.serviceName ?? 'Dịch vụ #' + itemId,
    serviceType,
    regionId: row.countryId == null ? '' : String(row.countryId),
    vehicleRegionId: row.vehicleRegionId == null ? undefined : String(row.vehicleRegionId),
    segmentId: row.marketSegmentId == null ? (segmentId ?? 'all') : String(row.marketSegmentId),
    starTierId: row.starTierId == null ? undefined : String(row.starTierId),
    seasonId: row.seasonId == null ? '' : String(row.seasonId),
    contractId: row.priceContractId == null ? '' : String(row.priceContractId),
    contractCode: row.contractNumber ?? '',
    contractValidTo: row.contractValidTo ?? row.validTo,
    currency: row.currencyCode,
    net: row.netPrice ?? row.offerPrice ?? row.unitPrice,
    commonPrice: row.unitPrice,
    offerPrice: row.offerPrice,
    singleSupplement: row.singleSupplement,
    focPolicy:
      row.focPaidQuantity != null && row.focFreeQuantity != null
        ? { paid: row.focPaidQuantity, free: row.focFreeQuantity }
        : null,
    extraKmPrice: row.extraKmPrice,
    validFrom: row.validFrom,
    validTo: row.validTo,
    validity: rateValidity(row.validFrom, row.validTo, useDate),
  };
}

/** Fetch every page: client-side consumers must not silently lose prices after the first 100 rows. */
export async function searchRepository(query: RateQuery = {}): Promise<RateEntry[]> {
  const rows: RepositoryPrice[] = [];
  let page = 1;
  while (true) {
    const result = await httpClient.get<Paginated<RepositoryPrice>>('/prices/repository', {
      page,
      pageSize: 100,
      serviceCategory: query.serviceType ? toServiceCategory(query.serviceType) : undefined,
      countryId: query.regionId,
      marketSegmentId: query.segmentId,
      supplierId: query.supplierId,
      date: query.onlyValid !== false ? (query.useDate ?? today()) : undefined,
      search: query.search,
      starTierIds: query.starTierIds?.length ? query.starTierIds.join(',') : undefined,
    });
    if (!Array.isArray(result.data) || !Number.isInteger(result.meta?.totalPages))
      throw new Error('Dữ liệu Kho giá không đúng định dạng');
    rows.push(...result.data);
    if (page >= result.meta.totalPages) break;
    page += 1;
  }
  return rows.map((row) => toRateEntry(row, query.useDate ?? today(), query.segmentId));
}
