import type { ISODate, ISODateTime } from '@/types/common';

/**
 * Tiện ích ngày làm việc trên chuỗi `yyyy-MM-dd` theo UTC để tránh lệch múi giờ.
 * Mọi so sánh ngày trong nghiệp vụ (hiệu lực giá, mùa, HĐ) đi qua đây.
 */

const DAY_MS = 86_400_000;

export function parseISODate(date: ISODate): Date {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

export function toISODate(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: ISODate, days: number): ISODate {
  return toISODate(new Date(parseISODate(date).getTime() + days * DAY_MS));
}

/** Số ngày từ `from` tới `to` (to − from). */
export function diffDays(from: ISODate, to: ISODate): number {
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / DAY_MS);
}

/** 0 = Chủ Nhật … 6 = Thứ Bảy. */
export function weekdayOf(date: ISODate): number {
  return parseISODate(date).getUTCDay();
}

export function isWithin(date: ISODate, from: ISODate, to: ISODate): boolean {
  return date >= from && date <= to;
}

/** Hai khoảng ngày có giao nhau. */
export function rangesOverlap(aFrom: ISODate, aTo: ISODate, bFrom: ISODate, bTo: ISODate): boolean {
  return aFrom <= bTo && bFrom <= aTo;
}

/** Giao của hai khoảng; null nếu không giao. */
export function intersectRange(
  aFrom: ISODate,
  aTo: ISODate,
  bFrom: ISODate,
  bTo: ISODate,
): { from: ISODate; to: ISODate } | null {
  const from = aFrom > bFrom ? aFrom : bFrom;
  const to = aTo < bTo ? aTo : bTo;
  return from <= to ? { from, to } : null;
}

/** Ngày hôm nay (giờ máy) dạng yyyy-MM-dd. */
export function todayISO(now: Date = new Date()): ISODate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function nowISO(): ISODateTime {
  return new Date().toISOString();
}

/** Ngày của một thời điểm ISO (cắt phần giờ). */
export function dateOf(value: ISODate | ISODateTime): ISODate {
  return value.slice(0, 10);
}
