import { formatMoney, formatNumber } from '@/lib/format';

export type KpiUnit = 'count' | 'usd' | 'percent' | 'hours';

/** Số 1 số lẻ, bỏ ",0" khi tròn (44 · 14,2). */
function trimmed(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return formatNumber(rounded, Number.isInteger(rounded) ? 0 : 1);
}

/**
 * Giá trị chính của thẻ KPI + đơn vị nhỏ đi kèm. null → "—". `fractionDigits` cố định số lẻ cho
 * usd/percent (mặc định: usd làm tròn đơn vị, percent 1 số lẻ bỏ ",0").
 */
export function kpiValue(
  value: number | null,
  unit: KpiUnit,
  fractionDigits?: number,
): { text: string; unit?: string } {
  if (value === null || Number.isNaN(value)) return { text: '—' };
  switch (unit) {
    case 'usd':
      return { text: formatNumber(value, fractionDigits ?? 0), unit: 'US$' };
    case 'percent':
      return {
        text: `${fractionDigits === undefined ? trimmed(value) : formatNumber(value, fractionDigits)}%`,
      };
    case 'hours':
      return { text: trimmed(value), unit: 'giờ' };
    default:
      return { text: formatNumber(value) };
  }
}

export interface KpiDelta {
  direction: 'up' | 'down' | 'flat';
  tone: 'good' | 'bad' | 'neutral';
  /** Chữ hiển thị cạnh mũi tên, vd "12,5% so với kỳ trước". */
  text: string;
  /** Câu đầy đủ cho trình đọc màn hình, vd "Tăng 12,5% so với kỳ trước". */
  label: string;
}

/**
 * Chênh lệch so với kỳ trước: % → "điểm"; tiền → % thay đổi (kỳ trước 0 thì số tiền); giờ → "giờ".
 * `better: 'down'` khi giảm là tốt (thời gian duyệt).
 */
export function kpiDelta(
  value: number | null,
  previous: number | null | undefined,
  unit: KpiUnit,
  better: 'up' | 'down' = 'up',
): KpiDelta | null {
  if (value === null || previous === null || previous === undefined) return null;
  const diff = value - previous;
  const direction = Math.abs(diff) < 1e-9 ? 'flat' : diff > 0 ? 'up' : 'down';
  if (direction === 'flat')
    return { direction, tone: 'neutral', text: 'không đổi', label: 'Không đổi so với kỳ trước' };
  const abs = Math.abs(diff);
  let text: string;
  if (unit === 'percent') text = `${trimmed(abs)} điểm`;
  else if (unit === 'usd')
    text = previous > 0 ? `${trimmed((abs / previous) * 100)}%` : formatMoney(abs, 'USD');
  else if (unit === 'hours') text = `${formatNumber(Math.round(abs * 10) / 10, 1)} giờ`;
  else text = formatNumber(abs);
  return {
    direction,
    tone: better === direction ? 'good' : 'bad',
    text: `${text} so với kỳ trước`,
    label: `${direction === 'up' ? 'Tăng' : 'Giảm'} ${text} so với kỳ trước`,
  };
}
