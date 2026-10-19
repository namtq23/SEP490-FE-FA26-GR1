import type { Currency } from '@/types/common';

/**
 * Định dạng ô nhập tiền vi-VN khi đang gõ: "." ngăn nghìn, "," thập phân.
 * VND không lẻ; USD tối đa 2 số lẻ. Hàm thuần để test và để MoneyInput giữ vị trí con trỏ.
 */

const FRACTION_DIGITS: Record<Currency, number> = { VND: 0, USD: 2 };

const groupThousands = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Chữ người dùng gõ → chữ hiển thị đã định dạng (giữ dấu "," đang gõ dở với USD). */
export function formatMoneyInput(text: string, currency: Currency): string {
  const negative = text.trim().startsWith('-') || text.trim().startsWith('−');
  const maxFraction = FRACTION_DIGITS[currency];
  const commaAt = maxFraction > 0 ? text.indexOf(',') : -1;
  const intRaw = (commaAt >= 0 ? text.slice(0, commaAt) : text).replace(/\D/g, '');
  const fracRaw =
    commaAt >= 0
      ? text
          .slice(commaAt + 1)
          .replace(/\D/g, '')
          .slice(0, maxFraction)
      : '';
  const intPart = intRaw.replace(/^0+(?=\d)/, '');
  if (!intPart && commaAt < 0) return negative ? '-' : '';
  const grouped = groupThousands(intPart || '0');
  return `${negative ? '-' : ''}${grouped}${commaAt >= 0 ? `,${fracRaw}` : ''}`;
}

/** Chữ hiển thị → số gửi API (null khi trống). */
export function parseMoneyInput(text: string, currency: Currency): number | null {
  const formatted = formatMoneyInput(text, currency);
  if (!formatted || formatted === '-') return null;
  const value = Number(formatted.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/** Số từ API → chữ hiển thị trong ô nhập (không ép đủ số lẻ để dễ sửa). */
export function moneyToInput(value: number | null | undefined, currency: Currency): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  const fixed = currency === 'VND' ? String(Math.round(value)) : String(Math.round(value * 100) / 100);
  return formatMoneyInput(fixed.replace('.', ','), currency);
}

/** Số chữ số đứng trước vị trí `caret` — dùng đặt lại con trỏ sau khi định dạng lại. */
export function digitsBefore(text: string, caret: number): number {
  return text.slice(0, caret).replace(/[^\d,]/g, '').length;
}

/** Vị trí con trỏ trong chữ mới sao cho đứng sau đúng `count` chữ số (và dấu ","). */
export function caretAfterDigits(text: string, count: number): number {
  if (count <= 0) return text.startsWith('-') ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[\d,]/.test(text[i])) seen++;
    if (seen === count) return i + 1;
  }
  return text.length;
}
