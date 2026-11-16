import type { TourQuery } from '../services/tours.types';

/** Nhóm thời lượng hay dùng khi seller tìm tour (khách hỏi "tour 3–4 ngày"). */
export const DURATION_RANGES = [
  { key: '1-2', label: '1–2 ngày', min: 1, max: 2 },
  { key: '3-4', label: '3–4 ngày', min: 3, max: 4 },
  { key: '5-7', label: '5–7 ngày', min: 5, max: 7 },
  { key: '8-plus', label: 'Trên 7 ngày', min: 8, max: undefined },
] as const;

export type DurationKey = (typeof DURATION_RANGES)[number]['key'];

export function durationRange(key: string | null) {
  return DURATION_RANGES.find((r) => r.key === key);
}

/** Đọc bộ lọc từ URL (`?q=&days=3-4&by=me&page=2`) thành truy vấn API. */
export function tourQueryFromParams(params: URLSearchParams, pageSize = 20): TourQuery {
  const range = durationRange(params.get('days'));
  const by = params.get('by');
  const status = params.get('status');
  return {
    page: Math.max(1, Number(params.get('page')) || 1),
    pageSize,
    search: params.get('q')?.trim() || undefined,
    minDays: range?.min,
    maxDays: range?.max,
    createdBy: by && /^(me|[1-9]\d*)$/.test(by) ? by : undefined,
    status: status === 'DRAFT' || status === 'ACTIVE' ? status : undefined,
  };
}
