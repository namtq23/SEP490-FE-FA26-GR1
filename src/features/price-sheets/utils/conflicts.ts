import type { Id } from '@/types/common';
import type { PriceCell } from '../services/price-sheet.types';
import { netPrice, offerAboveCommonPct } from './cell-price';

/** Ngưỡng lệch bất thường so với cùng ô mùa trước (service-pricing.md). */
export const CONFLICT_THRESHOLD_PCT = 20;

export type CellConflict =
  | { kind: 'deviation'; deviationPct: number; previousNet: number }
  | { kind: 'offer_above_common'; pct: number };

/**
 * Cờ chênh lệch khi duyệt: ô lệch >20% so với cùng ô (mục × phân khúc) mùa trước,
 * hoặc offer > giá chung. Trả về map cellId → danh sách cờ.
 */
export function detectConflicts(cells: PriceCell[], previousCells: PriceCell[]): Map<Id, CellConflict[]> {
  const prev = new Map(previousCells.map((c) => [`${c.serviceItemId}:${c.segmentId}`, c]));
  const result = new Map<Id, CellConflict[]>();
  for (const cell of cells) {
    const flags: CellConflict[] = [];
    const now = netPrice(cell);
    const before = netPrice(prev.get(`${cell.serviceItemId}:${cell.segmentId}`));
    if (now !== null && before !== null) {
      const deviationPct = ((now - before) / before) * 100;
      if (Math.abs(deviationPct) > CONFLICT_THRESHOLD_PCT)
        flags.push({ kind: 'deviation', deviationPct, previousNet: before });
    }
    const offerPct = offerAboveCommonPct(cell);
    if (offerPct !== null) flags.push({ kind: 'offer_above_common', pct: offerPct });
    if (flags.length) result.set(cell.id, flags);
  }
  return result;
}
