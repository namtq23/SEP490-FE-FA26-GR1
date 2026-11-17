import { today } from '@/lib/clock';

export type PriceStatus = 'inactive' | 'expired' | 'upcoming' | 'active';

export const PRICE_STATUS_LABELS: Record<PriceStatus, string> = {
  inactive: 'Đã ngừng dùng',
  expired: 'Hết hiệu lực',
  upcoming: 'Sắp áp dụng',
  active: 'Còn hiệu lực',
};

/** Trạng thái một dòng giá trong Kho giá theo ngày hôm nay. Giá đã ngừng dùng (lịch sử) luôn là `inactive`. */
export function priceStatus(
  row: { isActive: boolean; validFrom: string; validTo: string },
  now: string = today(),
): PriceStatus {
  if (!row.isActive) return 'inactive';
  if (row.validTo < now) return 'expired';
  if (row.validFrom > now) return 'upcoming';
  return 'active';
}
