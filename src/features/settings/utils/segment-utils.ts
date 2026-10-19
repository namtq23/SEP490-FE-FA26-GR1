import type { MarketSegment } from '../services/catalog.types';

/** Mã phân khúc: chữ hoa, số, gạch dưới (EAST_ASIA). */
export const SEGMENT_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,19}$/;
/** Mã quốc gia ISO-3166 alpha-2. */
export const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

/** Kiểm tra phân khúc mới/sửa: mã duy nhất, markup tối thiểu ≤ tối đa. */
export function validateSegment(
  input: Pick<MarketSegment, 'code' | 'markupMinPct' | 'markupMaxPct'> & { id?: string },
  segments: MarketSegment[],
): string | null {
  if (!SEGMENT_CODE_PATTERN.test(input.code)) return 'Mã gồm chữ hoa, số, gạch dưới (vd EAST_ASIA)';
  if (segments.some((s) => s.id !== input.id && s.code === input.code)) {
    return `Mã phân khúc ${input.code} đã tồn tại`;
  }
  if (input.markupMinPct > input.markupMaxPct) return 'Markup tối thiểu phải ≤ tối đa';
  return null;
}

/** Chuẩn hoá danh sách mã quốc gia: chữ hoa, bỏ trùng, giữ thứ tự nhập. */
export function normalizeCountries(codes: string[]): string[] {
  return [...new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean))];
}
