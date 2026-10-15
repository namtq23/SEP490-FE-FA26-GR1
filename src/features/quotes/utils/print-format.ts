import { parseISODate } from '@/lib/dates';
import type { ISODate } from '@/types/common';
import type { PrintLanguage } from '../services/quotation.types';
import { PRINT_LABELS } from './print-labels';

/**
 * Định dạng số theo ngôn ngữ bản in (PM uỷ quyền):
 * VI "507,50 US$" · EN và 中文 "507.50 USD" (chấm thập phân, phẩy hàng nghìn).
 */
const VI_USD = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const EN_USD = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatPrintAmount(value: number, lang: PrintLanguage): string {
  return (lang === 'vi' ? VI_USD : EN_USD).format(value);
}

export function printCurrency(lang: PrintLanguage): string {
  return lang === 'vi' ? 'US$' : 'USD';
}

export function formatPrintMoney(value: number, lang: PrintLanguage): string {
  return `${formatPrintAmount(value, lang)} ${printCurrency(lang)}`;
}

/** Ngày: VI/EN dd/MM/yyyy · 中文 yyyy年M月d日. */
export function formatPrintDate(date: ISODate, lang: PrintLanguage): string {
  const d = parseISODate(date);
  const day = d.getUTCDate();
  const month = d.getUTCMonth() + 1;
  const year = d.getUTCFullYear();
  if (lang === 'zh') return `${year}年${month}月${day}日`;
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

export function formatPrintWeekday(date: ISODate, lang: PrintLanguage): string {
  return PRINT_LABELS[lang].weekdays[parseISODate(date).getUTCDay()] ?? '';
}
