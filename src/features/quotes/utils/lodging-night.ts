import type { QuotationDay } from '../services/quotation.types';

/**
 * Ngày nào phải có khách sạn cho đêm cuối ngày (UC-T04).
 * Tour đã nhập số đêm cho ít nhất một ngày: theo số đêm của từng ngày. Tour cũ chưa nhập số đêm nào
 * (mặc định 0) thì giữ quy tắc cũ: mọi ngày trừ ngày cuối, tức `dayNo <= số đêm của chuyến`.
 */
export function nightsConfigured(days: Pick<QuotationDay, 'nights'>[]): boolean {
  return days.some((d) => (d.nights ?? 0) > 0);
}

export function needsLodging(
  day: Pick<QuotationDay, 'dayNo' | 'nights'>,
  configured: boolean,
  tripNights: number,
): boolean {
  if (day.dayNo <= 0) return false;
  return configured ? (day.nights ?? 0) > 0 : day.dayNo <= tripNights;
}
