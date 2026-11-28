import { addDays, diffDays } from '@/lib/dates';
import { artForDay, hasVietnameseMarks, properName, translateDayTitle, translatePlaces } from '@/lib/places';
import type { ISODate } from '@/types/common';
import type { ServiceType } from '@/types/common';
import { SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { BackendQuotationDetail, BackendQuotationItem } from '../services/quotation-detail.api';
import { isOptionCode } from '../services/quotation-pax-tiers.adapter';
import type { OptionCode, PrintLanguage } from '../services/quotation.types';
import type { ExportDetail } from './export-options';
import { dayMeals } from './day-meals';
import { localISODate } from './local-date';
import type { TierRow } from './pax-tiers';
import { tierLabel } from './pax-tiers';
import type { PrintDay, PrintModel, PrintOption, PrintOptionDiffRow } from './print-content';
import { formatPrintDate, formatPrintWeekday } from './print-format';
import { PRINT_LABELS } from './print-labels';
import { customerOptionLabel } from './print-options';
import { singleSupplementIncluded, singleSupplementOfOption } from './single-supplement';
import { tourLabel, type MissingTranslation } from './print-translation';
import { printTerms } from './quote-terms';

/**
 * Bản gửi khách song ngữ cho báo giá THẬT (UC-Q01): dựng PrintModel từ chi tiết BE.
 * Chỉ dùng giá bán — không đọc trường giá vốn, lãi hay markup nào.
 */
export interface ApiPrintContext {
  ownerName: string;
  today: ISODate;
  /** Phụ thu phòng đơn áp dụng (tiền báo giá) từ BE; thiếu thì dùng số đã lưu trên báo giá. */
  singleSupplement?: number | null;
}

export interface ApiPrintSelection {
  options?: OptionCode[];
  detail?: ExportDetail;
  /** Bảng bậc đã quy USD; null/undefined = một cột giá theo số khách hiện tại. */
  tiers?: TierRow[] | null;
  focPerPaying?: number;
  /** Kèm bảng giá trẻ em; mặc định có. */
  childRates?: boolean;
}

export interface ApiOptionChoice {
  code: OptionCode;
  name?: string;
  pricePerPaxUsd: number;
}

const CATEGORY_TYPE: Record<string, ServiceType> = {
  ACCOMMODATION: 'hotel',
  TRANSPORT: 'vehicle',
  DINING: 'restaurant',
  ATTRACTION: 'attraction',
  VISA: 'visa',
};

const DRAFT_NOTICE: Record<PrintLanguage, string> = {
  vi: 'BẢN NHÁP · Chưa đủ giá cho toàn bộ dịch vụ, chưa phải báo giá hoàn chỉnh.',
  en: 'DRAFT · Prices are not yet complete for every service. This is not a final quotation.',
  zh: '草稿 · 部分服务尚未报价，并非最终报价。',
};

/** Quy về USD như bảng bậc của màn báo giá; null khi không quy đổi được. */
export function toUsd(detail: BackendQuotationDetail, amount: number): number | null {
  if (detail.currencyCode === 'USD') return amount;
  return detail.exchangeRateBaseCurrency === 'USD' ? amount * detail.exchangeRate : null;
}

/** Bản gửi khách in bằng USD; báo giá tiền tệ khác mà không quy đổi được thì không xuất. */
export function exportBlockReason(detail: BackendQuotationDetail): string | null {
  return toUsd(detail, 1) === null
    ? `Bản gửi khách hiện chỉ hỗ trợ báo giá USD (báo giá này dùng ${detail.currencyCode}).`
    : null;
}

const appliedItems = (detail: BackendQuotationDetail) => detail.items.filter((i) => i.isApplied);

/** Phương án có dòng, đủ giá — đưa được cho khách. Không có phương án nào thì coi cả báo giá là "A". */
function optionMembers(
  detail: BackendQuotationDetail,
): { code: OptionCode; name?: string; ids: Set<number>; price: number }[] {
  const applied = new Set(appliedItems(detail).map((i) => i.id));
  const real = detail.options
    .filter((o) => isOptionCode(o.code))
    .map((o) => ({
      code: o.code as OptionCode,
      name: o.name || undefined,
      ids: new Set(o.itemIds.filter((id) => applied.has(id))),
      price: o.pricePerPerson,
    }));
  if (real.length) return real;
  return [{ code: 'A', ids: applied, price: detail.pricePerPerson }];
}

/** Phương án đủ điều kiện đưa vào Trình xuất: có dòng, không dòng nào chờ giá, quy đổi được USD. */
export function apiOptionChoices(detail: BackendQuotationDetail): ApiOptionChoice[] {
  if (exportBlockReason(detail)) return [];
  const unpriced = new Set(detail.unpricedItemIds ?? []);
  return optionMembers(detail)
    .filter((o) => o.ids.size > 0 && ![...o.ids].some((id) => unpriced.has(id)))
    .map((o) => ({ code: o.code, name: o.name, pricePerPaxUsd: toUsd(detail, o.price) ?? 0 }));
}

/** Dịch vụ không phải khách sạn: tên theo ngôn ngữ; thiếu bản dịch → tiếng Việt + đánh dấu thiếu. */
export function itemLabel(
  item: BackendQuotationItem,
  lang: PrintLanguage,
): { text: string; missing: boolean } {
  if (lang === 'vi') return { text: item.name, missing: false };
  const translated = lang === 'en' ? item.nameEn : item.nameZh;
  return translated?.trim() ? { text: translated, missing: false } : { text: item.name, missing: true };
}

/** Tên NCC/khách sạn: bản EN/中文 nếu có, không thì bỏ dấu tên tiếng Việt (tên riêng không tính là thiếu). */
export function supplierText(item: BackendQuotationItem, lang: PrintLanguage): string {
  const vi = item.supplierName ?? item.name;
  if (lang === 'vi') return vi;
  const own = lang === 'en' ? item.supplierNameEn : (item.supplierNameZh ?? item.supplierNameEn);
  return own?.trim() ? own : properName(vi, lang);
}

const isHotel = (item: BackendQuotationItem) => item.serviceCategory === 'ACCOMMODATION';
/** #175: tên dịch vụ + lựa chọn tương đương: "X hoặc Y hoặc tương đương" (tên riêng ở EN/中文 bỏ dấu). */
const textOf = (item: BackendQuotationItem, lang: PrintLanguage) => {
  const main = isHotel(item) ? supplierText(item, lang) : itemLabel(item, lang).text;
  const alternatives = (item.alternatives ?? []).map((a) => (lang === 'vi' ? a : properName(a, lang)));
  if (!alternatives.length) return main;
  const L = PRINT_LABELS[lang];
  const sep = lang === 'zh' ? L.or : ` ${L.or} `;
  return `${[main, ...alternatives].join(sep)}${lang === 'zh' ? '' : ' '}${L.orEquivalent}`;
};

/**
 * Các lựa chọn thay thế nhau gom thành một "slot": cùng một mục tour mẫu, hoặc (#176) dòng riêng của phương án
 * cùng ngày, cùng loại dịch vụ — để bản in ghép "KS X (Phương án A) hoặc KS Y (Phương án B)" thay vì in rời.
 * Dòng chung của mọi phương án tự thành slot.
 */
function groupSlots(
  items: BackendQuotationItem[],
  members: Map<OptionCode, Set<number>>,
  codes: OptionCode[],
): BackendQuotationItem[][] {
  const shared = (item: BackendQuotationItem) => codes.every((c) => members.get(c)?.has(item.id));
  const slots = new Map<string, BackendQuotationItem[]>();
  for (const item of items) {
    const key = item.tourItemId
      ? `t${item.tourItemId}`
      : shared(item)
        ? `i${item.id}`
        : `d${item.dayNumber ?? 0}-${item.serviceCategory ?? ''}`;
    slots.set(key, [...(slots.get(key) ?? []), item]);
  }
  return [...slots.values()];
}

interface DayLine {
  text: string;
  hotel: boolean;
}

/** Mỗi slot một dòng: các phương án dùng cùng dịch vụ thì in tên; khác nhau thì "X (Phương án A) hoặc Y (Phương án B)". */
function dayLines(
  items: BackendQuotationItem[],
  members: Map<OptionCode, Set<number>>,
  codes: OptionCode[],
  lang: PrintLanguage,
  /** Khu vực của ngày khi có nghỉ đêm (UC-T04): "Nghỉ đêm tại Hạ Long". */
  place?: string,
): DayLine[] {
  const L = PRINT_LABELS[lang];
  const overnight = place ? L.overnightIn(place) : L.overnight;
  const order = (slot: BackendQuotationItem[]) =>
    (isHotel(slot[0]) ? 1000 : 0) + Math.min(...slot.map((m) => m.itemOrder));
  const lines: DayLine[] = [];
  for (const slot of groupSlots(items, members, codes).sort((a, b) => order(a) - order(b))) {
    const variants = new Map<string, { names: string; codes: OptionCode[] }>();
    for (const code of codes) {
      const own = slot.filter((m) => members.get(code)?.has(m.id));
      if (!own.length) continue;
      const key = own.map((m) => m.id).join('|');
      const entry = variants.get(key) ?? {
        names: [...new Set(own.map((m) => textOf(m, lang)))].join(', '),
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
    const hotel = isHotel(slot[0]);
    lines.push({ text: hotel ? `${overnight}: ${text}` : text, hotel });
  }
  // Có nghỉ đêm ở khu vực nhưng chưa có khách sạn: vẫn in "Nghỉ đêm tại …".
  if (place && !lines.some((l) => l.hotel)) lines.push({ text: overnight, hotel: true });
  return lines;
}

/** Khách sạn (hoặc dịch vụ khác biệt) của từng phương án + số đêm — cột "Khách sạn & dịch vụ" ở bảng giá. */
function optionHighlights(
  items: BackendQuotationItem[],
  members: Map<OptionCode, Set<number>>,
  codes: OptionCode[],
  code: OptionCode,
  lang: PrintLanguage,
) {
  const L = PRINT_LABELS[lang];
  const slots = groupSlots(items, members, codes);
  const signature = (slot: BackendQuotationItem[], c: OptionCode) =>
    slot
      .filter((m) => members.get(c)?.has(m.id))
      .map((m) => m.id)
      .join('|');
  const differs = (slot: BackendQuotationItem[]) => new Set(codes.map((c) => signature(slot, c))).size > 1;
  const varying = slots.filter(differs);
  const pick = (varying.length ? varying : slots.filter((s) => isHotel(s[0]))).flatMap((s) =>
    s.filter((m) => members.get(code)?.has(m.id)),
  );
  const counts = new Map<string, number>();
  for (const item of pick) {
    const units = isHotel(item) ? Math.max(1, item.occurrenceCount) : 0;
    const name = textOf(item, lang);
    counts.set(name, (counts.get(name) ?? 0) + units);
  }
  const lodging = new Set(items.filter(isHotel).map((i) => i.dayNumber));
  const varyingNights = new Set(varying.filter((s) => isHotel(s[0])).map((s) => s[0].dayNumber));
  const lines = [...counts].map(([name, n]) => (n > 0 ? `${name} · ${L.nights(n)}` : name));
  return {
    lines,
    text: lines.join(' · '),
    identicalNights: varyingNights.size > 0 && varyingNights.size < lodging.size,
  };
}

function missingTranslations(
  detail: BackendQuotationDetail,
  items: BackendQuotationItem[],
  lang: PrintLanguage,
  tourMissing: boolean,
): MissingTranslation[] {
  if (lang === 'vi') return [];
  const out = new Map<string, MissingTranslation>();
  if (tourMissing) out.set('tour', { key: 'tour', kind: 'tour', label: detail.tourName, detail: 'Tên tour' });
  for (const item of [...items].sort(
    (a, b) => (a.dayNumber ?? 0) - (b.dayNumber ?? 0) || a.itemOrder - b.itemOrder,
  )) {
    if (isHotel(item) || !itemLabel(item, lang).missing) continue;
    const key = `svc:${item.name.toLowerCase()}`;
    if (out.has(key)) continue;
    out.set(key, {
      key,
      kind: 'service',
      label: item.name,
      detail: `${item.supplierName ?? 'Dịch vụ'}${item.dayNumber ? ` · Ngày ${item.dayNumber}` : ''}`,
      supplierId: item.supplierId ? String(item.supplierId) : undefined,
    });
  }
  for (const day of detail.itinerary ?? []) {
    const note = day.description?.trim();
    if (note && hasVietnameseMarks(note)) {
      out.set(`note:${day.dayNumber}`, {
        key: `note:${day.dayNumber}`,
        kind: 'note',
        label: note,
        detail: `Ghi chú Ngày ${day.dayNumber}`,
      });
    }
  }
  return [...out.values()];
}

/** Tên khu vực của ngày để in "Nghỉ đêm tại …" (chỉ khi ngày có nghỉ đêm); EN/中文 dịch địa danh, không dịch được thì bỏ dấu. */
function placeName(
  day: { areaName?: string | null; nights?: number },
  lang: PrintLanguage,
): string | undefined {
  const name = day.areaName?.trim();
  if (!name || (day.nights ?? 0) <= 0) return undefined;
  if (lang === 'vi') return name;
  const translated = translatePlaces(name, lang);
  return hasVietnameseMarks(translated) ? properName(name, lang) : translated;
}

/**
 * #176 — "Các phương án khác nhau ở đâu": mỗi hàng một ngày × loại dịch vụ có khác biệt, mỗi cột một phương án,
 * để khách thấy chọn A hay B thì nhận được gì, ở ngày nào.
 */
function optionDiff(
  items: BackendQuotationItem[],
  members: Map<OptionCode, Set<number>>,
  codes: OptionCode[],
  lang: PrintLanguage,
): PrintOptionDiffRow[] {
  const L = PRINT_LABELS[lang];
  const keys = new Map<string, { day: number; type: ServiceType }>();
  for (const item of items) {
    const type = CATEGORY_TYPE[item.serviceCategory ?? ''];
    if (type) keys.set(`${item.dayNumber ?? 0}|${type}`, { day: item.dayNumber ?? 0, type });
  }
  const rows: PrintOptionDiffRow[] = [];
  for (const { day, type } of [...keys.values()].sort(
    (a, b) => a.day - b.day || SERVICE_TYPE_ORDER.indexOf(a.type) - SERVICE_TYPE_ORDER.indexOf(b.type),
  )) {
    const here = items.filter(
      (i) => (i.dayNumber ?? 0) === day && CATEGORY_TYPE[i.serviceCategory ?? ''] === type,
    );
    const cells = codes.map((c) => {
      const own = here.filter((i) => members.get(c)?.has(i.id));
      return own.length ? [...new Set(own.map((i) => textOf(i, lang)))].join(', ') : '';
    });
    const ids = codes.map((c) =>
      here
        .filter((i) => members.get(c)?.has(i.id))
        .map((i) => i.id)
        .join('|'),
    );
    if (new Set(ids).size <= 1) continue;
    rows.push({
      day: day > 0 ? L.day(day) : '—',
      item: L.categoryShort[type],
      cells: cells.map((c) => c || L.notIncludedInOption),
    });
  }
  return rows;
}

export function buildApiPrintModel(
  detail: BackendQuotationDetail,
  lang: PrintLanguage,
  ctx: ApiPrintContext,
  selection: ApiPrintSelection = {},
): PrintModel {
  const L = PRINT_LABELS[lang];
  const end = lang === 'zh' ? '。' : '.';
  const singleSupplement = ctx.singleSupplement ?? detail.singleRoomSupplement ?? 0;
  const supplementIncluded = singleSupplementIncluded(detail);
  // E1-06: phụ thu riêng từng phương án, cộng từ các dòng đã lưu (kể cả bản đã gửi; không chờ API tính giá).
  // Bản gửi trước 0045 (không dòng nào có phòng đơn): mức cho một khách đã lưu, dùng chung.
  const supplementOf = (code: string) =>
    supplementIncluded ? singleSupplementOfOption(detail, code) : singleSupplement;
  const choices = apiOptionChoices(detail).filter(
    (o) => !selection.options || selection.options.includes(o.code),
  );
  const codes = choices.map((o) => o.code);
  const memberList = optionMembers(detail);
  const members = new Map(memberList.map((o) => [o.code, o.ids]));
  const inChosen = new Set(codes.flatMap((c) => [...(members.get(c) ?? [])]));
  const items = appliedItems(detail).filter((i) => inChosen.has(i.id));

  const days = Math.max(detail.itinerary?.length ?? 0, diffDays(detail.startDate, detail.endDate) + 1);
  const nights = Math.max(0, days - 1);
  const tour = tourLabel({ tourName: detail.tourName, days, nights }, lang);
  const issuedDate = detail.sentAt ? localISODate(detail.sentAt) : ctx.today;
  const validUntil = formatPrintDate(detail.validUntil.slice(0, 10), lang);
  const tiers = selection.tiers?.length ? selection.tiers : null;
  const types = new Set(items.map((i) => CATEGORY_TYPE[i.serviceCategory ?? '']).filter(Boolean));
  const custom = printTerms(detail, lang, L, validUntil);
  const draft = !!detail.unpricedItemIds?.length || !!detail.invalidPriceItemIds?.length;

  let identicalNights = false;
  const options: PrintOption[] = choices.map((o) => {
    const h = optionHighlights(items, members, codes, o.code, lang);
    identicalNights ||= h.identicalNights;
    return {
      code: o.code,
      label: customerOptionLabel(o.code, o.name, lang),
      hotels: h.text,
      highlights: h.lines,
      pricePerPaxUsd: o.pricePerPaxUsd,
      singleSupplementUsd: toUsd(detail, supplementOf(o.code)) ?? 0,
      tierPrices: (tiers ?? []).map((t) => t.cells.find((c) => c.code === o.code)?.pricePerPaxUsd ?? 0),
    };
  });

  const dayList: PrintDay[] = [...(detail.itinerary ?? [])]
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((day) => {
      const date = addDays(detail.startDate, day.dayNumber - 1);
      const title = translateDayTitle(day.title ?? '', undefined, lang);
      const lines = dayLines(
        items.filter((i) => i.dayNumber === day.dayNumber),
        members,
        codes.length ? codes : ['A'],
        lang,
        placeName(day, lang),
      );
      const note = day.description?.trim() || undefined;
      const meals = dayMeals(items, day.dayNumber);
      const parts = [...lines.map((l) => l.text), ...(note ? [note] : [])];
      return {
        dayNo: day.dayNumber,
        heading: title ? `${L.day(day.dayNumber)} · ${title}` : L.day(day.dayNumber),
        dateText: `${formatPrintWeekday(date, lang)} ${formatPrintDate(date, lang)}`,
        art: artForDay(day.title ?? ''),
        text: parts.length ? `${parts.join(lang === 'zh' ? '。' : '. ')}${end}` : '',
        overnight: lines.find((l) => l.hotel)?.text,
        services: lines.map((l) => l.text),
        meals: meals.length ? L.mealsLine(meals) : undefined,
        note,
      };
    });

  return {
    partner: detail.partnerName,
    tour: tour.text,
    travelDates: `${formatPrintDate(detail.startDate, lang)} – ${formatPrintDate(detail.endDate, lang)}`,
    group: L.groupText(detail.payingGuestCount, detail.focGuestCount),
    preparedBy: `${properName(ctx.ownerName, lang)} · ${L.sales}`,
    conditions: detail.isNoShopping ? L.noShopping : L.withShopping,
    issued: formatPrintDate(issuedDate, lang),
    validUntil,
    detail: selection.detail ?? 'services',
    days: dayList,
    included: [
      ...SERVICE_TYPE_ORDER.filter((t) => types.has(t)).map((t) => L.includedByType[t](nights)),
      ...custom.extraIncluded,
    ],
    // #176: Sale đã soạn "Không bao gồm" thì in đúng danh sách đó.
    // E1-06: phụ thu phòng đơn đã gồm trong giá thì không liệt kê ở "Không bao gồm".
    notIncluded: custom.notIncluded ?? [
      ...L.notIncludedItems.filter((x) => !(supplementIncluded && x === L.notIncludedSingle)),
      ...(types.has('visa') ? [] : [L.visaFees]),
    ],
    optionDiff: codes.length > 1 ? optionDiff(items, members, codes, lang) : [],
    options,
    tierColumns: tiers ? tiers.map((t) => ({ label: L.paxRange(tierLabel(t.tier)) })) : null,
    tierBasis: L.tierBasis(selection.focPerPaying ?? 15),
    singleSupplementUsd:
      toUsd(detail, supplementOf(detail.options.find((o) => o.isSelected)?.code ?? '')) ?? 0,
    singleSupplementIncluded: supplementIncluded,
    basedOn: L.basedOn(detail.payingGuestCount, detail.focGuestCount),
    identicalNights,
    terms: custom.terms,
    missing: missingTranslations(detail, items, lang, tour.missing),
    draftNotice: draft ? DRAFT_NOTICE[lang] : undefined,
    childRates: selection.childRates ?? true,
  };
}
