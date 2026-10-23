import type { Currency, ISODate, ISODateTime } from '@/types/common';
import { parseISODate } from './dates';

/** Định dạng vi-VN (EXPERIENCE › Voice and Tone): 4.250.000 ₫ · 507,50 US$ · dd/MM/yyyy. */

const VND = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const USD = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const CURRENCY_SYMBOL: Record<Currency, string> = { VND: '₫', USD: 'US$' };

/** Số theo tiền tệ, không ký hiệu: VND không lẻ, USD 2 số lẻ. */
export function formatAmount(value: number, currency: Currency): string {
  return currency === 'VND' ? VND.format(Math.round(value)) : USD.format(value);
}

/** Số + ký hiệu tiền tệ, vd "4.250.000 ₫", "507,50 US$". Số âm có dấu − (U+2212). */
export function formatMoney(value: number, currency: Currency): string {
  const text = formatAmount(Math.abs(value), currency);
  return `${value < 0 ? '−' : ''}${text} ${CURRENCY_SYMBOL[currency]}`;
}

export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/** Phần trăm vi-VN, vd 11,9%. `value` là số phần trăm (11.9), không phải tỉ lệ. */
export function formatPercent(value: number, fractionDigits = 1): string {
  return `${formatNumber(value, fractionDigits)}%`;
}

/** Phần trăm có dấu, vd "+15%", "−8%". */
export function formatSignedPercent(value: number, fractionDigits = 0): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(value), fractionDigits)}%`;
}

/** Ngày theo lịch của một mốc: `yyyy-MM-dd` giữ nguyên; mốc có giờ (ISO UTC) đổi sang ngày giờ máy. */
export function localDateOf(value: ISODate | ISODateTime): ISODate {
  if (value.length <= 10) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * dd/MM/yyyy. Ngày thuần (`yyyy-MM-dd`) không đổi múi giờ; mốc có giờ lấy ngày theo giờ máy
 * (02:00 giờ VN ngày 06/10 lưu là 05/10T19:00Z → vẫn hiện 06/10).
 */
export function formatDate(value: ISODate | ISODateTime | undefined | null): string {
  if (!value) return '';
  const d = parseISODate(localDateOf(value));
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

/** dd/MM (ngắn, trong câu chữ cùng năm). */
export function formatDayMonth(value: ISODate): string {
  return formatDate(value).slice(0, 5);
}

export function formatTime(value: ISODateTime): string {
  const d = new Date(value);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDateTime(value: ISODateTime): string {
  return `${formatDate(value)} ${formatTime(value)}`;
}

const WEEKDAY_LABELS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** "Thứ Năm 10/12/2026". */
export function formatWeekdayDate(value: ISODate): string {
  return `${WEEKDAY_LABELS[parseISODate(value).getUTCDay()]} ${formatDate(value)}`;
}

export function weekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS[weekday] ?? '';
}

/** Dung lượng file "2,4 MB" / "860 KB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Khoảng ngày "01/10–19/12/2026" (rút gọn năm khi trùng). */
export function formatDateRange(from: ISODate, to: ISODate): string {
  if (from.slice(0, 4) === to.slice(0, 4)) return `${formatDayMonth(from)}–${formatDate(to)}`;
  return `${formatDate(from)}–${formatDate(to)}`;
}
