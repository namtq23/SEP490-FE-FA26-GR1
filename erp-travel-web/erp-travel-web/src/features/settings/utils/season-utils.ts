import { isWithin, rangesOverlap } from '@/lib/dates';
import type { ISODate } from '@/types/common';
import type { Season, SeasonType } from '../services/catalog.types';

export const SEASON_TYPE_LABELS: Record<SeasonType, string> = {
  peak: 'Cao điểm',
  off_peak: 'Thấp điểm',
  shoulder: 'Giao mùa',
  holiday: 'Lễ, Tết',
};

/** Mùa áp cho một ngày: mùa chứa ngày có ưu tiên cao nhất. */
export function seasonOn(seasons: Season[], date: ISODate): Season | undefined {
  return seasons
    .filter((s) => isWithin(date, s.startDate, s.endDate))
    .sort((a, b) => b.priority - a.priority)[0];
}

/**
 * Kiểm tra mùa mới/sửa: đến ≥ từ; không trùng khoảng ngày với mùa CÙNG mức ưu tiên
 * ("Trùng Xuân 2027 — đặt ưu tiên khác").
 */
export function validateSeason(
  input: Pick<Season, 'startDate' | 'endDate' | 'priority'> & { id?: string },
  seasons: Season[],
): string | null {
  if (input.endDate < input.startDate) return 'Ngày kết thúc phải sau ngày bắt đầu';
  const clash = seasons.find(
    (s) =>
      s.id !== input.id &&
      s.priority === input.priority &&
      rangesOverlap(s.startDate, s.endDate, input.startDate, input.endDate),
  );
  return clash ? `Trùng ${clash.name} — đặt ưu tiên khác` : null;
}

export type SeasonStatus = 'active' | 'upcoming' | 'expired' | 'disabled';

/** Trạng thái hiển thị của mùa theo ngày: Đang áp dụng · Sắp áp dụng · Hết hiệu lực · Đã tắt. */
export function seasonStatus(
  season: Pick<Season, 'startDate' | 'endDate' | 'disabled'>,
  today: ISODate,
): SeasonStatus {
  if (season.disabled) return 'disabled';
  if (today > season.endDate) return 'expired';
  if (today < season.startDate) return 'upcoming';
  return 'active';
}
