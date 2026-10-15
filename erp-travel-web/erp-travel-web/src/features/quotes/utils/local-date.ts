import { todayISO } from '@/lib/dates';
import { formatDateTime } from '@/lib/format';
import type { ISODate, ISODateTime } from '@/types/common';

/** Ngày theo giờ máy của một mốc ISO UTC (gửi lúc 02:40 sáng 06/10 giờ VN vẫn là 06/10, không phải 05/10). */
export function localISODate(value: ISODateTime): ISODate {
  return todayISO(new Date(value));
}

/** "06/10/2026" theo giờ máy. */
export function formatLocalDate(value: ISODateTime | undefined): string {
  return value ? formatDateTime(value).slice(0, 10) : '';
}
