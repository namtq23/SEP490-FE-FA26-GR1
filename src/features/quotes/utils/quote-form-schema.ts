import { z } from 'zod';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { Quotation, QuotationHeaderInput } from '../services/quotation.types';

/**
 * Form thông tin đoàn (EXPERIENCE › QuoteHeaderForm). Ô số nhận chuỗi người dùng gõ
 * (cho phép "26.000", "15,5") rồi chuyển thành số — lỗi hiện dưới trường bằng tiếng Việt.
 */

const digitsOnly = (text: string) => text.replace(/[.\s]/g, '');
const decimal = (text: string) => text.replace(/\s/g, '').replace(',', '.');

function intField(label: string, min: number, max: number, minMessage?: string) {
  return z
    .string()
    .trim()
    .min(1, `Nhập ${label}`)
    .transform(digitsOnly)
    .pipe(
      z
        .string()
        .regex(/^\d+$/, `${capitalize(label)} là số nguyên`)
        .transform(Number)
        .pipe(
          z
            .number()
            .min(min, minMessage ?? `${capitalize(label)} tối thiểu ${min}`)
            .max(max, `${capitalize(label)} tối đa ${max}`),
        ),
    );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const quoteHeaderFields = z.object({
  partnerName: z.string().trim().min(1, 'Nhập tên đối tác').max(120, 'Tên đối tác tối đa 120 ký tự'),
  partnerCountry: z.string(),
  tourName: z.string().trim().min(1, 'Nhập tên tour').max(160, 'Tên tour tối đa 160 ký tự'),
  segmentId: z.string().min(1, 'Chọn phân khúc'),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Chọn ngày khởi hành'),
  days: intField('số ngày', 1, 30, 'Ít nhất 1 ngày'),
  nights: intField('số đêm', 0, 30),
  pax: intField('số khách', 0, 500),
  groupFoc: intField('FOC đoàn', 0, 50),
  exchangeRate: intField('tỷ giá', 1_000, 1_000_000, 'Tỷ giá VND/USD từ 1.000 đến 1.000.000'),
  noShopping: z.boolean(),
  markupPct: z
    .string()
    .trim()
    .min(1, 'Nhập markup')
    .transform(decimal)
    .pipe(
      z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/, 'Markup là số, tối đa 2 số lẻ')
        .transform(Number)
        .pipe(z.number().max(100, 'Markup tối đa 100%')),
    ),
});

export const quoteHeaderSchema = quoteHeaderFields.refine((v) => v.nights <= v.days, {
  path: ['nights'],
  message: 'Số đêm không vượt quá số ngày',
});

/** Giá trị form (chuỗi người dùng gõ). */
export type QuoteHeaderFormValues = z.input<typeof quoteHeaderSchema>;
/** Giá trị đã kiểm (số). */
export type QuoteHeaderFormOutput = z.output<typeof quoteHeaderSchema>;
export type QuoteHeaderField = keyof QuoteHeaderFormValues;

/** Kiểm một trường lẻ (tính lại ngay khi gõ); trả giá trị đã chuyển hoặc undefined nếu sai. */
export function parseHeaderField<K extends QuoteHeaderField>(
  field: K,
  value: QuoteHeaderFormValues[K],
): QuoteHeaderFormOutput[K] | undefined {
  const result = quoteHeaderFields.shape[field].safeParse(value);
  return result.success ? (result.data as QuoteHeaderFormOutput[K]) : undefined;
}

/** Markup mặc định = giữa khoảng markup gợi ý của phân khúc (làm tròn 0,5). */
export function segmentDefaultMarkup(segment: Pick<MarketSegment, 'markupMinPct' | 'markupMaxPct'>): number {
  return Math.round(((segment.markupMinPct + segment.markupMaxPct) / 2) * 2) / 2;
}

/** Số trong ô form: "26.000" cho tỷ giá, "15,5" cho markup. */
function formatFormNumber(value: number, thousands = false): string {
  if (thousands) return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value);
  return String(value).replace('.', ',');
}

export function headerToFormValues(
  quote?: Partial<Pick<Quotation, keyof QuotationHeaderInput>>,
): QuoteHeaderFormValues {
  const num = (v: number | undefined, thousands = false) =>
    v === undefined ? '' : formatFormNumber(v, thousands);
  return {
    partnerName: quote?.partnerName ?? '',
    partnerCountry: quote?.partnerCountry ?? '',
    tourName: quote?.tourName ?? '',
    segmentId: quote?.segmentId ?? '',
    departureDate: quote?.departureDate ?? '',
    days: num(quote?.days),
    nights: num(quote?.nights),
    pax: num(quote?.pax),
    groupFoc: num(quote?.groupFoc),
    exchangeRate: num(quote?.exchangeRate, true),
    noShopping: quote?.noShopping ?? false,
    markupPct: num(quote?.markupPct),
  };
}

export function formOutputToHeader(values: QuoteHeaderFormOutput): QuotationHeaderInput {
  return {
    ...values,
    partnerName: values.partnerName.trim(),
    tourName: values.tourName.trim(),
    partnerCountry: values.partnerCountry || undefined,
  };
}
