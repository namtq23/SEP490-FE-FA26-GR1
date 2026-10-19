import { formatWeekdayDate, localDateOf } from '@/lib/format';
import type { ISODate } from '@/types/common';
import type { AuditChange, AuditLog } from '../services/audit.types';

export interface AuditDayGroup {
  date: ISODate;
  /** "Thứ Sáu 09/10/2026". */
  label: string;
  rows: AuditLog[];
}

/** Nhóm nhật ký (đã sắp mới → cũ) theo ngày. */
export function groupByDay(logs: AuditLog[]): AuditDayGroup[] {
  const groups: AuditDayGroup[] = [];
  for (const log of logs) {
    const date = localDateOf(log.at);
    const last = groups[groups.length - 1];
    if (last?.date === date) last.rows.push(log);
    else groups.push({ date, label: formatWeekdayDate(date), rows: [log] });
  }
  return groups;
}

/** Thay đổi để hiển thị: ưu tiên theo trường; dữ liệu cũ chỉ có cũ → mới. */
export function displayChanges(log: AuditLog): AuditChange[] {
  if (log.changes?.length) return log.changes;
  if (log.before || log.after) return [{ field: '', before: log.before, after: log.after }];
  return [];
}
