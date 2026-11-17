import { formatNumber } from '@/lib/format';
import type { ServiceType } from '@/types/common';
import { VISA_KIND_LABELS, type ServiceItem } from '../services/service-item.types';

const uniq = <T>(values: T[]) => [...new Set(values)];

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
      if (!kinds.length) return '—';
      return kinds.length > 2 ? `${kinds.slice(0, 2).join(' + ')} +${kinds.length - 2}` : kinds.join(' + ');
    }
    case 'visa': {
      const kinds = uniq(active.flatMap((i) => (i.type === 'visa' ? [i.visaTypeName ?? VISA_KIND_LABELS[i.visaKind]] : [])));
      return kinds.length ? kinds.join(', ') : '—';
    }
  }
}
