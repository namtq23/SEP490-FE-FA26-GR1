import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { round2, toUsd } from '@/lib/money';
import type { Id, ServiceType } from '@/types/common';
import type { RateEntry } from '@/features/rates/services/rate.types';
import { normalizeSearch } from '../../utils/list-filters';

/** Đơn vị NET trong ngăn Kho giá (khách sạn không ghi: mặc định /phòng/đêm). */
export const NET_UNITS: Record<ServiceType, string> = {
  hotel: '',
  vehicle: '/chuyến',
  restaurant: '/suất',
  attraction: '/vé',
  visa: '/khách',
};

export function usdOf(entry: Pick<RateEntry, 'net' | 'currency'>, exchangeRate: number): number {
  return round2(toUsd(entry.net, entry.currency, exchangeRate));
}

/** "KS 5★ quốc tế" cho khách sạn; loại dịch vụ cho phần còn lại. */
export function typeLabel(
  entry: Pick<RateEntry, 'serviceType' | 'starTierId'>,
  tiers: Map<Id, string>,
): string {
  if (entry.serviceType === 'hotel') {
    const tier = entry.starTierId ? tiers.get(entry.starTierId) : undefined;
    return tier ? `KS ${tier}` : 'Khách sạn';
  }
  return SERVICE_TYPE_LABELS[entry.serviceType];
}

export function matchesRateSearch(
  entry: Pick<RateEntry, 'supplierName' | 'serviceName' | 'serviceCode'>,
  q: string,
) {
  const query = normalizeSearch(q);
  return (
    !query ||
    normalizeSearch(`${entry.supplierName} ${entry.serviceName} ${entry.serviceCode}`).includes(query)
  );
}

/** Tên ngắn NCC cho chân ngăn: "Furama Resort Đà Nẵng" → "Furama". */
export function shortSupplier(name: string): string {
  return name.split(' ')[0] ?? name;
}
