/**
 * Đọc số người dùng gõ theo vi-VN: "1,5" (thập phân phẩy), "950.000" (nhóm nghìn chấm),
 * "1.250.000,5"; chấp nhận "1.5" khi phần lẻ ≤ 2 chữ số. Trả null nếu không phải số.
 */
export function parseViNumber(raw: string): number | null {
  const t = raw.replace(/\s/g, '');
  if (!t) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  if (/^\d+(,\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  if (/^\d+\.\d{1,2}$/.test(t)) return Number(t);
  return null;
}

/** Số → chuỗi để điền lại vào ô nhập (thập phân phẩy, không nhóm nghìn). */
export function toViInput(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return String(value).replace('.', ',');
}

/** Số có số lẻ không vượt `maxDecimals`. */
export function hasMaxDecimals(value: number, maxDecimals: number): boolean {
  const factor = 10 ** maxDecimals;
  return Math.abs(Math.round(value * factor) - value * factor) < 1e-6;
}
