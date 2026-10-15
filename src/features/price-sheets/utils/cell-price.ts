import type { Currency } from '@/types/common';
import type { PriceCell } from '../services/price-sheet.types';

/** Giá NET = offer nếu có, ngược lại giá chung (service-pricing.md). */
export function netPrice(
  cell: Pick<PriceCell, 'commonPrice' | 'offerPrice'> | undefined | null,
): number | null {
  if (!cell) return null;
  const offer = cell.offerPrice ?? null;
  if (offer !== null && offer > 0) return offer;
  const common = cell.commonPrice ?? null;
  return common !== null && common > 0 ? common : null;
}

export function hasPrice(cell: Pick<PriceCell, 'commonPrice' | 'offerPrice'> | undefined | null): boolean {
  return netPrice(cell) !== null;
}

/** % offer cao hơn giá chung (>0 → cảnh báo, không chặn); null nếu không áp dụng. */
export function offerAboveCommonPct(cell: Pick<PriceCell, 'commonPrice' | 'offerPrice'>): number | null {
  if (!cell.offerPrice || !cell.commonPrice || cell.offerPrice <= cell.commonPrice) return null;
  return ((cell.offerPrice - cell.commonPrice) / cell.commonPrice) * 100;
}

/** % offer so với giá chung (âm = rẻ hơn), dùng cho dòng phụ "−7,6%". */
export function offerVsCommonPct(cell: Pick<PriceCell, 'commonPrice' | 'offerPrice'>): number | null {
  if (!cell.offerPrice || !cell.commonPrice) return null;
  return ((cell.offerPrice - cell.commonPrice) / cell.commonPrice) * 100;
}

export type PriceValidation = { ok: true; value: number } | { ok: false; message: string };

/**
 * Kiểm tra giá nhập (EXPERIENCE › Ô nhập sai): chữ, số âm, số 0, USD quá 2 số lẻ → lỗi.
 * Chấp nhận định dạng vi-VN ("3.640.000", "14,50") và số thuần.
 */
export function validatePriceInput(input: string | number, currency: Currency): PriceValidation {
  const invalid: PriceValidation = { ok: false, message: 'Giá phải là số lớn hơn 0' };
  let value: number;
  if (typeof input === 'number') {
    value = input;
  } else {
    const text = input.trim().replace(/\s|₫|US\$|đ/gi, '');
    if (!/^[\d.,]+$/.test(text)) return invalid;
    const normalized =
      currency === 'VND' ? text.replace(/[.,]/g, '') : text.replace(/\./g, '').replace(',', '.');
    value = Number(normalized);
  }
  if (!Number.isFinite(value) || value <= 0) return invalid;
  if (currency === 'USD' && Math.round(value * 100) !== value * 100) {
    return { ok: false, message: 'Giá USD tối đa 2 số lẻ' };
  }
  if (currency === 'VND' && !Number.isInteger(value))
    return { ok: false, message: 'Giá VND phải là số nguyên' };
  return { ok: true, value };
}
