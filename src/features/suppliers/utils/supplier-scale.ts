import { formatNumber } from '@/lib/format';
import type { ServiceType } from '@/types/common';
import { VISA_KIND_LABELS, type ServiceItem } from '../services/service-item.types';

const uniq = <T>(values: T[]) => [...new Set(values)];
const joinKinds = (kinds: string[]) =>
  kinds.length > 2 ? `${kinds.slice(0, 2).join(' + ')} +${kinds.length - 2}` : kinds.join(' + ');

/**
 * Cột "Hạng / quy mô" của danh sách NCC (S06): khách sạn = hạng sao; xe = loại ghế các tuyến;
 * nhà hàng = khoảng tiêu chuẩn suất; vé = loại vé; visa = loại visa. Chỉ tính mục còn dùng.
 */
export function supplierScale(type: ServiceType, items: ServiceItem[], starTierName?: string): string {
  const active = items.filter((i) => i.active);
  switch (type) {
    case 'hotel':
      return starTierName ?? '—';
    case 'vehicle': {
      const seats = uniq(active.flatMap((i) => (i.type === 'vehicle' ? [i.seats] : []))).sort(
        (a, b) => a - b,
      );
      return seats.length ? `${seats.join('/')} chỗ` : '—';
    }
    case 'restaurant': {
      const usd = active.flatMap((i) => (i.type === 'restaurant' ? [i.standardUsd] : []));
      if (!usd.length) return '—';
      const min = Math.min(...usd);
      const max = Math.max(...usd);
      return min === max
        ? `suất ${formatNumber(min)} US$`
        : `suất ${formatNumber(min)}–${formatNumber(max)} US$`;
    }
    case 'attraction': {
      const kinds = uniq(
        active.flatMap((i) => (i.type === 'attraction' ? [i.ticketType.toLowerCase()] : [])),
      );
      return kinds.length ? joinKinds(kinds) : '—';
    }
    case 'visa': {
      const kinds = uniq(
        active.flatMap((i) => (i.type === 'visa' ? [i.visaTypeName ?? VISA_KIND_LABELS[i.visaKind]] : [])),
      );
      return kinds.length ? kinds.join(', ') : '—';
    }
  }
}

/** `SupplierScale` BE trả kèm mỗi dòng `GET /suppliers` (cột "Hạng / quy mô"). */
export interface ApiSupplierScale {
  starRating: number | null;
  starTierName: string | null;
  seatCapacities: number[];
  mealPrice: { min: number; max: number; currencyCode: string } | null;
  ticketTypes: string[];
  visaTypes: string[];
}

/** Cùng cách hiển thị với `supplierScale` (mock), nhưng từ dữ liệu BE đã gom sẵn. */
export function formatApiScale(type: ServiceType, scale: ApiSupplierScale | undefined): string {
  if (!scale) return '—';
  switch (type) {
    case 'hotel':
      return scale.starTierName ?? (scale.starRating ? `${scale.starRating}★` : '—');
    case 'vehicle':
      return scale.seatCapacities.length ? `${scale.seatCapacities.join('/')} chỗ` : '—';
    case 'restaurant': {
      const p = scale.mealPrice;
      if (!p) return '—';
      const cur = p.currencyCode === 'USD' ? 'US$' : p.currencyCode;
      return p.min === p.max
        ? `suất ${formatNumber(p.min)} ${cur}`
        : `suất ${formatNumber(p.min)}–${formatNumber(p.max)} ${cur}`;
    }
    case 'attraction':
      return scale.ticketTypes.length ? joinKinds(uniq(scale.ticketTypes.map((k) => k.toLowerCase()))) : '—';
    case 'visa':
      return scale.visaTypes.length ? scale.visaTypes.join(', ') : '—';
  }
}
