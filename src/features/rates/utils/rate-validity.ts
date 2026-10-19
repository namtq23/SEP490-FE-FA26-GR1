import type { ISODate } from '@/types/common';
import type { RateValidity } from '../services/rate.types';

/**
 * Hiệu lực của một giá tại ngày sử dụng:
 * Còn hiệu lực (từ ≤ ngày ≤ đến) · Sắp áp dụng (ngày < từ) · Hết hiệu lực (ngày > đến).
 */
export function rateValidity(validFrom: ISODate, validTo: ISODate, useDate: ISODate): RateValidity {
  if (useDate < validFrom) return 'upcoming';
  if (useDate > validTo) return 'expired';
  return 'valid';
}

export const RATE_VALIDITY_LABELS: Record<RateValidity, string> = {
  valid: 'Còn hiệu lực',
  upcoming: 'Sắp áp dụng',
  expired: 'Hết hiệu lực',
};
