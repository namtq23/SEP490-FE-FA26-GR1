import { formatDate, formatTime, localDateOf } from '@/lib/format';
import type { ISODate, ISODateTime } from '@/types/common';
import type { TaskItem, TaskUrgency } from '../services/dashboard.types';

const URGENCY_RANK: Record<TaskUrgency, number> = { danger: 0, warning: 1, normal: 2 };

/** Sắp theo khẩn cấp (bị trả/quá hạn → sắp hạn/chờ → còn lại), cùng mức thì cũ trước. */
export function sortTasks(tasks: TaskItem[]): TaskItem[] {
  return [...tasks].sort(
    (a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || (a.at ?? '').localeCompare(b.at ?? ''),
  );
}

/** "14:05" nếu trong ngày `day`, ngược lại "05/10/2026 14:05". */
export function whenText(at: ISODateTime, day: ISODate): string {
  const date = localDateOf(at);
  return date === day ? formatTime(at) : `${formatDate(date)} ${formatTime(at)}`;
}

/** "BG-2026-0142" hoặc "BG-2026-0142 · Bản sửa 1". */
export function quoteCode(q: { code: string; revision: number }): string {
  return q.revision ? `${q.code} · Bản sửa ${q.revision}` : q.code;
}

/** "20+1 khách". */
export function paxText(pax: number, foc: number): string {
  return `${pax}+${foc} khách`;
}

export function countTasks(...lists: TaskItem[][]): number {
  return lists.reduce((n, l) => n + l.length, 0);
}

export function tasksSubtitle(count: number): string {
  return count ? `${count} việc cần xử lý` : 'không còn việc nào';
}
