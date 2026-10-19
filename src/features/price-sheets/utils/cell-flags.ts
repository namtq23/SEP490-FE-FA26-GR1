import type { Id } from '@/types/common';
import type { PriceCell } from '../services/price-sheet.types';
import { detectConflicts } from './conflicts';
import { cellKey } from './draft-overlay';

/** Trạng thái phụ của ô ma trận (DESIGN › matrix-cell): lệch bất thường, offer > giá chung, bị gắn khi trả về. */
export interface CellFlags {
  /** Lệch >20% so với cùng ô mùa trước. */
  deviation?: { pct: number; previousNet: number };
  /** Offer cao hơn giá chung (%). */
  offerAbove?: number;
  /** Bị gắn khi trả về. */
  flagged?: boolean;
}

export function buildCellFlags(
  cells: PriceCell[],
  previousCells: PriceCell[],
  flaggedCellIds: Id[] = [],
): Map<string, CellFlags> {
  const out = new Map<string, CellFlags>();
  const conflicts = detectConflicts(cells, previousCells);
  const flagged = new Set(flaggedCellIds);
  for (const cell of cells) {
    const key = cellKey(cell.serviceItemId, cell.segmentId);
    const flags: CellFlags = {};
    for (const c of conflicts.get(cell.id) ?? []) {
      if (c.kind === 'deviation') flags.deviation = { pct: c.deviationPct, previousNet: c.previousNet };
      else flags.offerAbove = c.pct;
    }
    if (flagged.has(cell.id)) flags.flagged = true;
    if (flags.deviation || flags.offerAbove !== undefined || flags.flagged) out.set(key, flags);
  }
  return out;
}

/** Số ô có cờ lệch (lệch >20% hoặc offer > giá chung) — cột "Cờ" của hàng đợi duyệt. */
export function countConflicts(flags: Map<string, CellFlags>): number {
  let n = 0;
  flags.forEach((f) => {
    if (f.deviation || f.offerAbove !== undefined) n += 1;
  });
  return n;
}
