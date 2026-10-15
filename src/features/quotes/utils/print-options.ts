import { hasVietnameseMarks } from '@/lib/places';
import type { OptionCode, PrintLanguage, Quotation, QuotationItem } from '../services/quotation.types';
import { hotelName, type DayLookups } from './print-days';
import { PRINT_LABELS } from './print-labels';
import { serviceLabel } from './print-translation';
import { groupSlots, slotItemsFor } from './tour-options';

/** Phương án trên bản gửi khách: nhãn + các dòng khác biệt giữa các phương án được chọn. */

/** Tên phương án cho khách: tên Sale đặt in kèm khi không có chữ Việt (EN/中文), luôn kèm ở VI. */
export function customerOptionLabel(code: OptionCode, name: string | undefined, lang: PrintLanguage): string {
  const base = PRINT_LABELS[lang].option(code);
  if (!name || (lang !== 'vi' && hasVietnameseMarks(name))) return base;
  return `${base} · ${name}`;
}

export function optionHighlights(
  quote: Quotation,
  code: OptionCode,
  codes: OptionCode[],
  lang: PrintLanguage,
  lk: DayLookups,
) {
  const L = PRINT_LABELS[lang];
  const slots = [...groupSlots(quote.items).values()];
  const differs = (members: QuotationItem[]) =>
    new Set(
      codes.map((c) =>
        slotItemsFor(members, c)
          .map((i) => i.id)
          .join('|'),
      ),
    ).size > 1;
  const varying = slots.filter(differs);
  const pick = (varying.length ? varying : slots.filter((m) => m[0].serviceType === 'hotel')).flatMap((m) =>
    slotItemsFor(m, code),
  );
  const counts = new Map<string, number>();
  for (const item of pick) {
    const name = item.serviceType === 'hotel' ? hotelName(item, lang, lk) : serviceLabel(item, lang).text;
    const units = item.serviceType === 'hotel' ? Math.max(1, item.nights ?? 1) : 0;
    counts.set(name, (counts.get(name) ?? 0) + units);
  }
  const lodgingDays = new Set(quote.items.filter((i) => i.serviceType === 'hotel').map((i) => i.dayNo));
  const varyingNights = new Set(varying.filter((m) => m[0].serviceType === 'hotel').map((m) => m[0].dayNo));
  const lines = [...counts].map(([name, n]) => (n > 0 ? `${name} · ${L.nights(n)}` : name));
  return {
    lines,
    text: lines.join(' · '),
    identicalNights: varyingNights.size > 0 && varyingNights.size < lodgingDays.size,
  };
}
