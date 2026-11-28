import { addDays } from '@/lib/dates';
import { SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { Id, ISODate } from '@/types/common';
import type { OptionCode, PrintLanguage, Quotation } from '../services/quotation.types';
import { localISODate } from './local-date';
import { artForDay, countryName, properName, translateDayTitle, type ArtKey } from '@/lib/places';
import type { ExportDetail } from './export-options';
import { dayLines, type DayLookups } from './print-days';
import { customerOptionLabel, optionHighlights } from './print-options';

import { formatPrintDate, formatPrintWeekday } from './print-format';
import { PRINT_LABELS } from './print-labels';
import { collectMissingTranslations, tourLabel, type MissingTranslation } from './print-translation';
import type { QuotationCalculation } from './pricing.types';
import { tierLabel, type TierRow } from './pax-tiers';
import { optionNames } from './tour-options';

/** Mô hình bản gửi khách — không có giá vốn hay lãi ở bất kỳ trường nào. */
export interface PrintDay {
  dayNo: number;
  heading: string;
  dateText: string;
  art: ArtKey;
  /** Một đoạn văn: dịch vụ + nghỉ đêm + ghi chú. */
  text: string;
  /** Nghỉ đêm (mức "Kèm lịch trình"). */
  overnight?: string;
  /** Danh sách dịch vụ (mức "Kèm dịch vụ theo ngày"). */
  services: string[];
  /** "Bữa ăn: Sáng · Trưa · Tối" của ngày (UC-T03); chỉ có với báo giá thật. */
  meals?: string;
  note?: string;
}

export interface PrintOption {
  code: OptionCode;
  label: string;
  /** Khách sạn & dịch vụ khác biệt của phương án. */
  hotels: string;
  /** Như `hotels`, mỗi mục một dòng. */
  highlights: string[];
  pricePerPaxUsd: number;
  singleSupplementUsd: number;
  /** Giá/pax theo từng cột bậc (cùng thứ tự `tierColumns`). */
  tierPrices: number[];
}

/** Một hàng của bảng "Các phương án khác nhau ở đâu" (#176). */
export interface PrintOptionDiffRow {
  day: string;
  item: string;
  /** Theo thứ tự `options`. */
  cells: string[];
}

export interface PrintTierColumn {
  label: string;
}

export interface PrintModel {
  partner: string;
  tour: string;
  travelDates: string;
  group: string;
  preparedBy: string;
  conditions: string;
  issued: string;
  validUntil: string;
  detail: ExportDetail;
  days: PrintDay[];
  included: string[];
  notIncluded: string[];
  options: PrintOption[];
  /** Hàng khác biệt giữa các phương án (báo giá API, ≥ 2 phương án); rỗng/không có thì không in bảng. */
  optionDiff?: PrintOptionDiffRow[];
  /** Có bảng bậc pax → cột theo bậc; null → một cột giá theo số khách hiện tại. */
  tierColumns: PrintTierColumn[] | null;
  tierBasis: string;
  singleSupplementUsd: number;
  /** E1-06: báo giá API — phụ thu là tổng các dòng lưu trú, đã gồm trong giá (không ghi "/khách"). */
  singleSupplementIncluded?: boolean;
  basedOn: string;
  identicalNights: boolean;
  terms: string[];
  missing: MissingTranslation[];
  /** Báo giá thật chưa đủ giá: in dòng "BẢN NHÁP" đầu tờ. */
  draftNotice?: string;
  /** In bảng giá trẻ em (tính từ `options[].pricePerPaxUsd`). */
  childRates?: boolean;
}

export interface PrintLookups extends DayLookups {
  regions: Map<Id, string>;
  ownerName: string;
  today: ISODate;
}

export interface PrintSelection {
  options?: OptionCode[];
  detail?: ExportDetail;
  /** Bảng bậc (đã tính) khi kèm bậc pax. */
  tiers?: TierRow[] | null;
  focPerPaying?: number;
  /** Kèm bảng giá trẻ em; mặc định có. */
  childRates?: boolean;
}

export function buildPrintModel(
  quote: Quotation,
  calc: QuotationCalculation,
  lang: PrintLanguage,
  lk: PrintLookups,
  selection: PrintSelection = {},
): PrintModel {
  const L = PRINT_LABELS[lang];
  const issuedDate = quote.sentAt ? localISODate(quote.sentAt) : lk.today;
  const validUntil = formatPrintDate(addDays(issuedDate, 30), lang);
  const country = countryName(quote.partnerCountry, lang);
  const types = new Set(quote.items.map((i) => i.serviceType));
  const lastDay = addDays(quote.departureDate, Math.max(0, quote.days - 1));
  const hasHotels = quote.items.some((i) => i.serviceType === 'hotel');
  const names = optionNames(quote);
  const chosen = calc.options.filter(
    (o) => o.complete && hasHotels && (!selection.options || selection.options.includes(o.code)),
  );
  const codes = chosen.map((o) => o.code);
  const tiers = selection.tiers?.length ? selection.tiers : null;
  let identicalNights = false;
  const options: PrintOption[] = chosen.map((o) => {
    const snapshot = quote.totalsSnapshot && o.code === quote.selectedOption ? quote.totalsSnapshot : null;
    const h = optionHighlights(quote, o.code, codes, lang, lk);
    identicalNights ||= h.identicalNights;
    return {
      code: o.code,
      label: customerOptionLabel(o.code, names.get(o.code), lang),
      hotels: h.text,
      highlights: h.lines,
      pricePerPaxUsd: snapshot?.pricePerPaxUsd ?? o.pricePerPaxUsd,
      singleSupplementUsd: snapshot?.singleSupplementPerPaxUsd ?? o.singleSupplementPerPaxUsd,
      tierPrices: (tiers ?? []).map((t) => t.cells.find((c) => c.code === o.code)?.pricePerPaxUsd ?? 0),
    };
  });

  return {
    partner: country ? `${quote.partnerName} (${country})` : quote.partnerName,
    tour: tourLabel(quote, lang).text,
    travelDates: `${formatPrintDate(quote.departureDate, lang)} – ${formatPrintDate(lastDay, lang)}`,
    group: L.groupText(quote.pax, quote.groupFoc),
    preparedBy: `${properName(lk.ownerName, lang)} · ${L.sales}`,
    conditions: quote.noShopping ? L.noShopping : L.withShopping,
    issued: formatPrintDate(issuedDate, lang),
    validUntil,
    detail: selection.detail ?? 'services',
    days: quote.itinerary.map((day) => {
      const date = addDays(quote.departureDate, day.dayNo - 1);
      const region = day.regionId ? lk.regions.get(day.regionId) : undefined;
      const title = translateDayTitle(day.title, region, lang);
      const lines = dayLines(quote, day.dayNo, codes.length ? codes : ['A'], lang, lk);
      const note = day.note?.trim() || undefined;
      const parts = [...lines.map((l) => l.text), ...(note ? [note] : [])];
      const end = lang === 'zh' ? '。' : '.';
      return {
        dayNo: day.dayNo,
        heading: title ? `${L.day(day.dayNo)} · ${title}` : L.day(day.dayNo),
        dateText: `${formatPrintWeekday(date, lang)} ${formatPrintDate(date, lang)}`,
        art: artForDay(day.title, region),
        text: parts.length ? `${parts.join(lang === 'zh' ? '。' : '. ')}${end}` : '',
        overnight: lines.find((l) => l.hotel)?.text,
        services: lines.map((l) => l.text),
        note,
      };
    }),
    included: SERVICE_TYPE_ORDER.filter((t) => types.has(t)).map((t) => L.includedByType[t](quote.nights)),
    notIncluded: types.has('visa') ? L.notIncludedItems : [...L.notIncludedItems, L.visaFees],
    options,
    tierColumns: tiers ? tiers.map((t) => ({ label: L.paxRange(tierLabel(t.tier)) })) : null,
    tierBasis: L.tierBasis(selection.focPerPaying ?? 15),
    singleSupplementUsd:
      quote.totalsSnapshot?.singleSupplementPerPaxUsd ?? calc.totals.singleSupplementPerPaxUsd,
    basedOn: L.basedOn(quote.pax, quote.groupFoc),
    identicalNights,
    terms: L.terms(validUntil),
    missing: collectMissingTranslations(quote, lang),
    childRates: selection.childRates ?? true,
  };
}
