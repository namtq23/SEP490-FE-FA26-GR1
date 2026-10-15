import { weekdayOf } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type { ISODate, ServiceType } from '@/types/common';
import { weekdayShort } from './rule-format';

/** "đêm thứ 7 12/12/2026" (khách sạn) · "thứ 7 12/12/2026" (dịch vụ khác). */
export function exampleDateText(type: ServiceType, date: ISODate): string {
  const day = weekdayShort(String(weekdayOf(date)));
  return `${type === 'hotel' ? 'đêm ' : ''}${day} ${formatDate(date)}`;
}
