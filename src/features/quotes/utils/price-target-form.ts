import type { PriceTargetInput } from '../services/quotation-price-advice.api';

export type TargetMode = 'price' | 'margin' | 'round';
export const ROUND_STEPS = [1, 5, 10] as const;

/**
 * Đọc ô nhập "giá mục tiêu" thành yêu cầu gửi BE. Trả null khi chưa hợp lệ:
 * giá > 0, % lãi trong [0; 100), "chỉ làm tròn" cần chọn bội số.
 * Dấu phẩy thập phân kiểu Việt ("175,5") được chấp nhận.
 */
export function parseTargetInput(
  mode: TargetMode,
  value: string,
  roundTo: number | null,
): PriceTargetInput | null {
  const step = roundTo === 1 || roundTo === 5 || roundTo === 10 ? roundTo : undefined;
  if (mode === 'round') return step ? { roundTo: step } : null;
  const n = Number(value.trim().replace(',', '.'));
  if (!value.trim() || !Number.isFinite(n)) return null;
  if (mode === 'price') return n > 0 ? { targetPricePerPerson: n, ...(step && { roundTo: step }) } : null;
  return n >= 0 && n < 100 ? { targetMarginPct: n, ...(step && { roundTo: step }) } : null;
}
