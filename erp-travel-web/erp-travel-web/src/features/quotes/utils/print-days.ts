import type { Id } from '@/types/common';
import type { OptionCode, PrintLanguage, Quotation, QuotationItem } from '../services/quotation.types';
import { PRINT_LABELS } from './print-labels';
import { serviceLabel, supplierLabel, type SupplierNames } from './print-translation';
import { groupSlots, slotItemsFor } from './tour-options';

/** Dòng dịch vụ theo ngày cho bản gửi khách — chỉ các phương án được chọn, không có giá. */
export interface DayLookups {
  suppliers: Map<Id, SupplierNames>;
  /** starTierId → số sao. */
  stars: Map<Id, number>;
}

export function hotelName(item: QuotationItem, lang: PrintLanguage, lk: DayLookups): string {
  const name = supplierLabel(item, item.supplierId ? lk.suppliers.get(item.supplierId) : undefined, lang);
  const stars = item.starTierId ? lk.stars.get(item.starTierId) : undefined;
  return stars ? `${name} ${stars}★` : name;
}

function itemText(item: QuotationItem, lang: PrintLanguage, lk: DayLookups): string {
  return item.serviceType === 'hotel' ? hotelName(item, lang, lk) : serviceLabel(item, lang).text;
}

export interface DayLine {
  text: string;
  hotel: boolean;
}

/**
 * Mỗi nhóm lựa chọn một dòng. Các phương án chọn dùng cùng dòng → in tên; khác nhau →
 * "X (Phương án A) hoặc Y (Phương án B)". Khách sạn đứng cuối, tiền tố "Nghỉ đêm".
 */
export function dayLines(
  quote: Pick<Quotation, 'items'>,
  dayNo: number,
  codes: OptionCode[],
  lang: PrintLanguage,
  lk: DayLookups,
): DayLine[] {
  const L = PRINT_LABELS[lang];
  const slots = [...groupSlots(quote.items.filter((i) => i.dayNo === dayNo)).values()];
  const order = (members: QuotationItem[]) =>
    (members[0].serviceType === 'hotel' ? 1000 : 0) + Math.min(...members.map((m) => m.sortOrder));
  const lines: DayLine[] = [];
  for (const members of slots.sort((a, b) => order(a) - order(b))) {
    const variants = new Map<string, { names: string; codes: OptionCode[] }>();
    for (const code of codes) {
      const items = slotItemsFor(members, code);
      if (!items.length) continue;
      const key = items.map((i) => i.id).join('|');
      const entry = variants.get(key) ?? {
        names: items.map((i) => itemText(i, lang, lk)).join(', '),
        codes: [],
      };
      entry.codes.push(code);
      variants.set(key, entry);
    }
    if (!variants.size) continue;
    const parts = [...variants.values()];
    const text =
      parts.length === 1 && parts[0].codes.length === codes.length
        ? parts[0].names
        : parts.map((p) => `${p.names} (${p.codes.map(L.option).join(', ')})`).join(` ${L.or} `);
    const hotel = members[0].serviceType === 'hotel';
    lines.push({ text: hotel ? `${L.overnight}: ${text}` : text, hotel });
  }
  return lines;
}
