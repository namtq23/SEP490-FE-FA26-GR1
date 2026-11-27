import type { ExchangeRateInput, ExchangeRatePeriod } from '../services/exchange-rates.api';

/** Khớp CHECK của BE: chặn gõ nhầm 25.4 hay 254.000.000. */
export const MIN_RATE = 1000;
export const MAX_RATE = 1_000_000;

export type PeriodState = 'current' | 'upcoming' | 'past';

export const periodState = (
  p: Pick<ExchangeRatePeriod, 'validFrom' | 'validTo'>,
  today: string,
): PeriodState => (p.validTo < today ? 'past' : p.validFrom > today ? 'upcoming' : 'current');

/** "25.400" / "25400" / "25 400" → 25400; chữ lạ → NaN; trống → null. */
export function parseRate(text: string): number | null {
  const t = text.trim().replace(/[\s.]/g, '').replace(',', '.');
  if (!t) return null;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

export interface RateForm {
  rate: string;
  validFrom: string;
  validTo: string;
  note: string;
}

export type RateFormErrors = Partial<Record<keyof RateForm, string>>;

/** Kiểm tra form trước khi gửi; trùng khoảng ngày do BE báo (409) vì cần cả danh sách mới nhất. */
export function validateRateForm(f: RateForm): { errors: RateFormErrors; input?: ExchangeRateInput } {
  const errors: RateFormErrors = {};
  const rate = parseRate(f.rate);
  if (rate === null) errors.rate = 'Nhập tỷ giá VND / USD.';
  else if (Number.isNaN(rate)) errors.rate = 'Tỷ giá phải là số (vd 25400).';
  else if (rate < MIN_RATE || rate > MAX_RATE) errors.rate = 'Tỷ giá VND/USD từ 1.000 đến 1.000.000.';
  if (!f.validFrom) errors.validFrom = 'Chọn ngày bắt đầu.';
  if (!f.validTo) errors.validTo = 'Chọn ngày kết thúc.';
  else if (f.validFrom && f.validTo < f.validFrom)
    errors.validTo = 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.';
  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    input: { rate: rate!, validFrom: f.validFrom, validTo: f.validTo, note: f.note.trim() || null },
  };
}

/** Kỳ chưa phủ tới: sau kỳ mới nhất còn ≤ 7 ngày, hoặc hôm nay không có kỳ nào → nhắc Tổng quản thêm kỳ. */
export function coverageWarning(periods: ExchangeRatePeriod[], today: string): string | null {
  if (!periods.some((p) => periodState(p, today) === 'current'))
    return 'Hôm nay chưa có tỷ giá: seller không lập được báo giá mới cho tới khi thêm kỳ.';
  const last = periods.reduce((a, b) => (a.validTo > b.validTo ? a : b));
  const days = Math.round((Date.parse(last.validTo) - Date.parse(today)) / 86_400_000);
  return days <= 7 ? `Kỳ tỷ giá cuối cùng hết hạn sau ${days} ngày — nên thêm kỳ tiếp theo.` : null;
}
