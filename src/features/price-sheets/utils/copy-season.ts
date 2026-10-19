import { roundPrice } from '@/lib/money';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';

/** Khoảng % hợp lệ khi sao chép mùa (CopySeasonDialog). */
export const COPY_PERCENT_MIN = -50;
export const COPY_PERCENT_MAX = 100;
export const COPY_PERCENT_STEP = 0.5;

/** Quy tắc làm tròn hiển thị dưới ô %. */
export const ROUNDING_NOTE = 'Làm tròn tới nghìn đồng (VND) hoặc 0,5 US$ (USD).';

function adjust(value: number | null, pct: number, cell: PriceCell): number | null {
  if (value === null || value <= 0) return null;
  return roundPrice(value * (1 + pct / 100), cell.currency);
}

/**
 * Sao chép toàn bộ ô từ mùa khác cùng NCC, điều chỉnh ±% (làm tròn nghìn VND / 0,5 USD).
 * Áp lên giá chung, offer, phụ thu phòng đơn, giá km phát sinh; giữ FOC và ghi chú.
 */
export function copySeasonCells(source: PriceCell[], pct: number): PriceCellPatch[] {
  return source.map((cell) => ({
    serviceItemId: cell.serviceItemId,
    segmentId: cell.segmentId,
    commonPrice: adjust(cell.commonPrice, pct, cell),
    offerPrice: adjust(cell.offerPrice, pct, cell),
    singleSupplement: adjust(cell.singleSupplement, pct, cell),
    extraKmPrice: adjust(cell.extraKmPrice, pct, cell),
    focPolicy: cell.focPolicy,
    note: cell.note,
  }));
}

export function isValidCopyPercent(pct: number): boolean {
  return (
    Number.isFinite(pct) &&
    pct >= COPY_PERCENT_MIN &&
    pct <= COPY_PERCENT_MAX &&
    Math.abs(pct / COPY_PERCENT_STEP - Math.round(pct / COPY_PERCENT_STEP)) < 1e-9
  );
}
