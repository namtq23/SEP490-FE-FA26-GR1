import type { ClipboardEvent } from 'react';
import type { ISODate } from '@/types/common';

/**
 * Ô `<input type="date">` của trình duyệt không nhận dán chữ "12/04/2027". Hai hàm này đọc ngày dán vào theo kiểu
 * Việt Nam (ngày trước, tháng sau) rồi trả về `yyyy-MM-dd` cho ô ngày.
 */

const DAY_FIRST = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{2}|\d{4})$/;
const YEAR_FIRST = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/;

function toIso(year: number, month: number, day: number): ISODate | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  // Loại ngày không tồn tại (31/02, 13/13): Date tự cuộn sang tháng khác.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day)
    return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** "12/04/2027", "12-4-2027", "12.04.27", "2027-04-12" → "2027-04-12"; chuỗi khác → null. Năm 2 chữ số hiểu là 20xx. */
export function parsePastedDate(text: string): ISODate | null {
  const value = text.trim();
  const dayFirst = DAY_FIRST.exec(value);
  if (dayFirst) {
    const [, d, m, y] = dayFirst;
    return toIso(y.length === 2 ? 2000 + Number(y) : Number(y), Number(m), Number(d));
  }
  const yearFirst = YEAR_FIRST.exec(value);
  if (yearFirst) {
    const [, y, m, d] = yearFirst;
    return toIso(Number(y), Number(m), Number(d));
  }
  return null;
}

/** onPaste cho ô ngày: dán được ngày thì ghi giá trị, không thì để trình duyệt xử lý như thường. */
export function onDatePaste(apply: (date: ISODate) => void) {
  return (event: ClipboardEvent<HTMLInputElement>) => {
    const date = parsePastedDate(event.clipboardData.getData('text'));
    if (!date) return;
    event.preventDefault();
    apply(date);
  };
}
