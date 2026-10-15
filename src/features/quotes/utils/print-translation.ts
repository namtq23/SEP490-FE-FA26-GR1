import type { Id } from '@/types/common';
import type { PrintLanguage, Quotation, QuotationItem } from '../services/quotation.types';
import { hasVietnameseMarks, properName, translatePlaces } from '@/lib/places';
import { PRINT_LABELS } from './print-labels';

/**
 * Bản dịch cho bản in (PM uỷ quyền): dịch vụ có tên EN/中文 tuỳ chọn; thiếu thì in tiếng Việt
 * và đếm "n mục chưa có bản …". Tên riêng (NCC, khách sạn) và địa danh không tính là thiếu.
 */
export interface MissingTranslation {
  key: string;
  kind: 'service' | 'tour' | 'note';
  /** Câu chữ tiếng Việt sẽ được in thay. */
  label: string;
  /** "Sao Việt Visa · Ngày 1". */
  detail?: string;
  supplierId?: Id;
}

export interface SupplierNames {
  name: string;
  nameEn?: string;
  nameZh?: string;
}

/** Tên dịch vụ theo ngôn ngữ in; `missing` = phải dùng tiếng Việt. */
export function serviceLabel(
  item: Pick<QuotationItem, 'serviceName' | 'serviceNameEn' | 'serviceNameZh'>,
  lang: PrintLanguage,
): { text: string; missing: boolean } {
  if (lang === 'vi') return { text: item.serviceName, missing: false };
  const translated = lang === 'en' ? item.serviceNameEn : item.serviceNameZh;
  return translated?.trim()
    ? { text: translated, missing: false }
    : { text: item.serviceName, missing: true };
}

/** Tên NCC/khách sạn: tên EN/中文 nếu có, không thì bỏ dấu tên tiếng Việt. */
export function supplierLabel(
  item: Pick<QuotationItem, 'supplierName'>,
  names: SupplierNames | undefined,
  lang: PrintLanguage,
): string {
  if (lang === 'vi') return item.supplierName;
  const own = lang === 'en' ? names?.nameEn : (names?.nameZh ?? names?.nameEn);
  return own?.trim() ? own : properName(item.supplierName, lang);
}

/** Tên tour: dịch địa danh, đổi "5N4Đ" thành "5 days 4 nights" / "5天4晚". */
export function tourLabel(
  quote: Pick<Quotation, 'tourName' | 'days' | 'nights'>,
  lang: PrintLanguage,
): { text: string; missing: boolean } {
  if (lang === 'vi') return { text: quote.tourName, missing: false };
  const duration = PRINT_LABELS[lang].duration(quote.days, quote.nights);
  const base = translatePlaces(quote.tourName, lang)
    .replace(/\s*\d+\s*N\s*\d+\s*Đ\s*$/i, '')
    .trim();
  const text = `${base}${lang === 'zh' ? ' ' : ', '}${duration}`;
  return { text, missing: hasVietnameseMarks(base) };
}

/** Các mục sẽ in bằng tiếng Việt vì thiếu bản dịch (mỗi tên dịch vụ đếm một lần). */
export function collectMissingTranslations(
  quote: Pick<Quotation, 'items' | 'itinerary' | 'tourName' | 'days' | 'nights'>,
  lang: PrintLanguage,
): MissingTranslation[] {
  if (lang === 'vi') return [];
  const out = new Map<string, MissingTranslation>();
  if (tourLabel(quote, lang).missing) {
    out.set('tour', { key: 'tour', kind: 'tour', label: quote.tourName, detail: 'Tên tour' });
  }
  const services = quote.items
    .filter((i) => i.serviceType !== 'hotel')
    .sort((a, b) => a.dayNo - b.dayNo || a.sortOrder - b.sortOrder);
  for (const item of services) {
    if (!serviceLabel(item, lang).missing) continue;
    const key = `svc:${item.serviceItemId ?? item.serviceName.toLowerCase()}`;
    if (out.has(key)) continue;
    out.set(key, {
      key,
      kind: 'service',
      label: item.serviceName,
      detail: `${item.supplierName} · Ngày ${item.dayNo}`,
      supplierId: item.supplierId,
    });
  }
  for (const day of quote.itinerary) {
    if (day.note?.trim() && hasVietnameseMarks(day.note)) {
      out.set(`note:${day.dayNo}`, {
        key: `note:${day.dayNo}`,
        kind: 'note',
        label: day.note,
        detail: `Ghi chú Ngày ${day.dayNo}`,
      });
    }
  }
  return [...out.values()];
}
