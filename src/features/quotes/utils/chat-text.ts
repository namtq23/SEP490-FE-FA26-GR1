import { addDays } from '@/lib/dates';
import type { PrintLanguage } from '../services/quotation.types';
import type { PrintModel } from './print-content';
import { formatPrintDate, formatPrintMoney } from './print-format';
import { printChildRows } from './print-child-rates';
import { PRINT_LABELS } from './print-labels';

/**
 * Text thuần dán vào WeChat/Zalo (CAP-24): tiêu đề, ngày, lịch trình 1 dòng/ngày, giá phương án × bậc
 * dạng dòng, phụ thu phòng đơn, hiệu lực. Dựng từ PrintModel nên không bao giờ có giá vốn/lãi.
 */
export interface ChatTextInput {
  model: PrintModel;
  code: string;
  lang: PrintLanguage;
  departureDate: string;
}

const HEADINGS: Record<PrintLanguage, { itinerary: string; price: string }> = {
  vi: { itinerary: 'Lịch trình', price: 'Giá tour mỗi khách' },
  en: { itinerary: 'Itinerary', price: 'Tour price per person' },
  zh: { itinerary: '行程', price: '每人团费' },
};

/** "N1 10/12 · Hà Nội: …" — rút phần "Ngày 1 · " khỏi tiêu đề vì đã có mã ngày ngắn. */
function dayLine(model: PrintModel, index: number, input: ChatTextInput): string {
  const L = PRINT_LABELS[input.lang];
  const day = model.days[index];
  const date = formatPrintDate(addDays(input.departureDate, day.dayNo - 1), input.lang);
  const short = input.lang === 'zh' ? date.replace(/^\d+年/, '') : date.slice(0, 5);
  const title = day.heading.split(' · ').slice(1).join(' · ');
  const base = model.detail === 'itinerary' ? (day.overnight ?? '') : day.services.join('; ');
  const body = [base, day.meals].filter(Boolean).join('; ');
  const head = `${L.dayShort(day.dayNo)} ${short}${title ? ` ${title}` : ''}`;
  return body ? `${head}: ${body}` : head;
}

export function buildChatText(input: ChatTextInput): string {
  const { model, lang, code } = input;
  const L = PRINT_LABELS[lang];
  const H = HEADINGS[lang];
  const perPax = (v: number) => `${formatPrintMoney(v, lang)}${L.perPax}`;
  const out: string[] = [
    `${L.quotation} ${code} · ${model.tour}`,
    `${model.partner} · ${model.travelDates} · ${model.group}`,
  ];

  if (model.detail !== 'price') {
    out.push('', `${H.itinerary}:`);
    model.days.forEach((_, k) => out.push(dayLine(model, k, input)));
  }

  out.push('', `${H.price}:`);
  if (!model.options.length) out.push(L.noValidOption);
  for (const o of model.options) {
    if (model.tierColumns) {
      out.push(o.label);
      model.tierColumns.forEach((col, k) => out.push(`- ${col.label}: ${perPax(o.tierPrices[k] ?? 0)}`));
    } else {
      out.push(`${o.label}: ${perPax(o.pricePerPaxUsd)}`);
    }
  }
  if (model.tierColumns) out.push(model.tierBasis);
  else out.push(model.basedOn);

  const singles = model.options.filter((o) => o.singleSupplementUsd > 0);
  if (singles.length) {
    // Gộp một số chỉ khi MỌI phương án in ra có cùng phụ thu; khác nhau (kể cả 0) thì ghi theo từng mã.
    const all = model.options;
    const same = all.every((o) => o.singleSupplementUsd === all[0].singleSupplementUsd);
    // E1-06: báo giá API — tổng phụ thu đã gồm trong giá, không phải mức "/khách".
    const label = model.singleSupplementIncluded ? L.singleSupplementIncluded : L.singleSupplement;
    const amount = model.singleSupplementIncluded ? (v: number) => formatPrintMoney(v, lang) : perPax;
    out.push(
      same
        ? `${label}: ${amount(all[0].singleSupplementUsd)}`
        : `${label}: ${all.map((o) => `${o.code} ${amount(o.singleSupplementUsd)}`).join(' · ')}`,
    );
  }
  const children = printChildRows(model, L);
  if (children.length) {
    out.push('', `${L.childTitle}:`);
    for (const row of children) {
      const prices = row.prices.every((p) => p === null)
        ? ''
        : model.options.length === 1
          ? ` (${formatPrintMoney(row.prices[0] ?? 0, lang)})`
          : ` (${model.options.map((o, k) => `${o.code} ${formatPrintMoney(row.prices[k] ?? 0, lang)}`).join(' · ')})`;
      out.push(`- ${row.label}: ${row.rate}${prices}`);
    }
  }
  out.push(`${L.validUntil}: ${model.validUntil}`);
  return out.join('\n');
}
