import type { QuotationDay } from '../services/quotation.types';

/**
 * Khu vực và số đêm của một ngày (UC-T04) ở dạng một dòng ngắn: "Hà Nội · nghỉ 1 đêm", "Hạ Long",
 * "nghỉ 2 đêm". Ngày chưa có khu vực và không nghỉ đêm → undefined.
 */
export function dayPlace(day: Pick<QuotationDay, 'areaName' | 'nights'>): string | undefined {
  const parts = [day.areaName?.trim(), (day.nights ?? 0) > 0 ? `nghỉ ${day.nights} đêm` : undefined].filter(
    (part): part is string => !!part,
  );
  return parts.length ? parts.join(' · ') : undefined;
}
