import { httpClient } from '@/lib/http-client';
import { today } from '@/lib/clock';
import { toServiceCategory, toServiceType, type ServiceCategory } from '@/lib/service-category';
import type { Paginated, ServiceType } from '@/types/common';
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
  /** UC-K03: bảng giá đã duyệt sinh ra giá này; null = nhập trực tiếp (BE cũ không gửi). */
  priceSheetId?: number | null;
  sheetVersion?: number | null;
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
    sheetId: row.priceSheetId == null ? '' : String(row.priceSheetId),
    sheetVersion: row.sheetVersion ?? 0,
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
async function fetchAllPages(params: Record<string, unknown>): Promise<RepositoryPrice[]> {
  const rows: RepositoryPrice[] = [];
  let page = 1;
  while (true) {
    const result = await httpClient.get<Paginated<RepositoryPrice>>('/prices/repository', {
      page,
      pageSize: 100,
      ...params,
    });
    if (!Array.isArray(result.data) || !Number.isInteger(result.meta?.totalPages))
      throw new Error('Dữ liệu Kho giá không đúng định dạng');
    rows.push(...result.data);
    if (page >= result.meta.totalPages) break;
    page += 1;
  }
  return rows;
}

export async function searchRepository(query: RateQuery = {}): Promise<RateEntry[]> {
  const rows = await fetchAllPages({
    serviceCategory: query.serviceType ? toServiceCategory(query.serviceType) : undefined,
    countryId: query.regionId,
    marketSegmentId: query.segmentId,
    supplierId: query.supplierId,
    date: query.onlyValid !== false ? (query.useDate ?? today()) : undefined,
    search: query.search,
    starTierIds: query.starTierIds?.length ? query.starTierIds.join(',') : undefined,
  });
  return rows.map((row) => toRateEntry(row, query.useDate ?? today(), query.segmentId));
}

/** BE nhận tối đa 100 id mỗi lần gọi. */
const LOOKUP_LIMIT = 100;
const chunks = <T>(list: T[]): T[][] =>
  Array.from({ length: Math.ceil(list.length / LOOKUP_LIMIT) }, (_, i) =>
    list.slice(i * LOOKUP_LIMIT, (i + 1) * LOOKUP_LIMIT),
  );

const SERVICE_TYPES: readonly string[] = ['hotel', 'vehicle', 'visa', 'restaurant', 'attraction'];

/** "hotel:12" → "ACCOMMODATION:12" (định dạng `serviceItemIds` của API); id sai dạng bị bỏ qua. */
function toLookupToken(serviceItemId: string): string | null {
  const [type, id, ...rest] = serviceItemId.split(':');
  if (rest.length || !type || !SERVICE_TYPES.includes(type) || !/^[1-9]\d*$/.test(id ?? '')) return null;
  return `${toServiceCategory(type as ServiceType)}:${id}`;
}

/**
 * Các ô giá cụ thể (so sánh ≤3, thêm vào báo giá): chỉ tải đúng các ô này, không tải cả Kho giá.
 * Vẫn lọc lại theo id ở client để đúng cả khi BE cũ bỏ qua tham số `ids` (khi đó chỉ chậm hơn).
 */
export async function getRepositoryEntries(cellIds: string[], useDate?: string): Promise<RateEntry[]> {
  const ids = [...new Set(cellIds.filter((id) => /^[1-9]\d*$/.test(id)))];
  if (!ids.length) return [];
  const wanted = new Set(ids);
  const rows = (await Promise.all(chunks(ids).map((part) => fetchAllPages({ ids: part.join(',') })))).flat();
  return rows.filter((row) => wanted.has(String(row.id))).map((row) => toRateEntry(row, useDate ?? today()));
}

/** Mọi ô giá (mọi phân khúc, mùa) của các dịch vụ — bảng so sánh chọn ô theo phân khúc và ngày dùng. */
export async function getRepositoryItemRates(
  serviceItemIds: string[],
  useDate?: string,
): Promise<RateEntry[]> {
  const wanted = new Set(serviceItemIds.filter((id) => toLookupToken(id) !== null));
  const tokens = [...new Set([...wanted].map((id) => toLookupToken(id) as string))];
  if (!tokens.length) return [];
  const rows = (
    await Promise.all(chunks(tokens).map((part) => fetchAllPages({ serviceItemIds: part.join(',') })))
  ).flat();
  return rows
    .map((row) => toRateEntry(row, useDate ?? today()))
    .filter((entry) => wanted.has(entry.serviceItemId));
}
