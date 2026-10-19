/** Ô sửa tại chỗ của lịch trình nhận số kiểu vi-VN: "13,50" → 13.5 · "1.250,5" → 1250.5 · rỗng → null · sai → undefined. */
export function parseCellNumber(text: string, decimals: 0 | 2): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  // Có phẩy → phẩy là thập phân, chấm là hàng nghìn; "13.5" (1–2 số lẻ, không phẩy) → chấm thập phân.
  const normalized = t.includes(',')
    ? t.replace(/\./g, '').replace(',', '.')
    : /^\d+\.\d{1,2}$/.test(t)
      ? t
      : t.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return undefined;
  const n = Number(normalized);
  if (decimals === 0 && !Number.isInteger(n)) return undefined;
  return decimals === 0 ? n : Math.round(n * 100) / 100;
}
