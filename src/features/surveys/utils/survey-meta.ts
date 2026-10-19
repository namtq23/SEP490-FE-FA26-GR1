import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { SupplierSummary } from '@/features/suppliers/services/supplier-view.types';

/** "Khách sạn 4★ · Đà Nẵng" cho dòng mô tả của phiếu khảo sát. */
export function hotelMeta(s: Pick<SupplierSummary, 'starTierName' | 'regionName'>): string {
  return [`${SERVICE_TYPE_LABELS.hotel}${s.starTierName ? ` ${s.starTierName}` : ''}`, s.regionName]
    .filter(Boolean)
    .join(' · ');
}
