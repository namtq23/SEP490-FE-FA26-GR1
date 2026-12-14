import { formatFocPolicy } from '@/features/quotes/utils/foc';
import { formatAmount } from '@/lib/format';
import type { ServiceType } from '@/types/common';
import type { PriceCell } from '../services/price-sheet.types';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { netPrice } from './cell-price';
import { cellKey } from './draft-overlay';
import type { DiffRow } from './sheet-diff';

type DetailCells = Pick<PriceSheetDetail, 'items' | 'segments' | 'cells'>;

function formatCellMeta(cell: PriceCell | undefined, serviceType: ServiceType): string | null {
  if (!cell) return null;
  const parts: string[] = [];
  if (cell.focPolicy) {
    parts.push(`FOC ${formatFocPolicy(cell.focPolicy, serviceType)}`);
  }
  if (cell.singleSupplement != null) {
    parts.push(`PT đơn ${formatAmount(cell.singleSupplement, cell.currency)}`);
  }
  if (cell.extraKmPrice != null) {
    parts.push(`Km phát sinh ${formatAmount(cell.extraKmPrice, cell.currency)}`);
  }
  if (cell.note?.trim()) {
    parts.push(`Ghi chú: ${cell.note.trim()}`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

function sameExtras(a: PriceCell | undefined, b: PriceCell | undefined): boolean {
  return (
    JSON.stringify(a?.focPolicy ?? null) === JSON.stringify(b?.focPolicy ?? null) &&
    (a?.singleSupplement ?? null) === (b?.singleSupplement ?? null) &&
    (a?.extraKmPrice ?? null) === (b?.extraKmPrice ?? null) &&
    (a?.note?.trim() ?? '') === (b?.note?.trim() ?? '')
  );
}

/**
 * So sánh hai phiên bản (VersionHistory → DiffDialog chỉ đọc): theo từng (mục dịch vụ × phân khúc)
 * của bản mới; đối chiếu cả NET, FOC, phụ thu đơn, km phát sinh và ghi chú. Mục chỉ có ở bản cũ được thêm cuối.
 */
export function versionDiff(older: DetailCells, newer: DetailCells): DiffRow[] {
  const oldByKey = new Map(older.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]));
  const newByKey = new Map(newer.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]));
  const items = [...newer.items, ...older.items.filter((o) => !newer.items.some((n) => n.id === o.id))];
  const rows: DiffRow[] = [];
  for (const item of items) {
    for (const seg of newer.segments) {
      const key = cellKey(item.id, seg.id);
      const oldCell = oldByKey.get(key);
      const newCell = newByKey.get(key);
      const before = netPrice(oldCell);
      const after = netPrice(newCell);
      const oldMeta = formatCellMeta(oldCell, item.type);
      const newMeta = formatCellMeta(newCell, item.type);
      if (before === null && after === null && oldMeta === null && newMeta === null) continue;
      const unchanged = before === after && sameExtras(oldCell, newCell);
      rows.push({
        rowNumber: rows.length + 1,
        serviceItemId: item.id,
        serviceLabel: item.name,
        segmentId: seg.id,
        segmentLabel: seg.name,
        status: before === null && oldMeta === null ? 'new' : unchanged ? 'unchanged' : 'changed',
        oldNet: before,
        newNet: after,
        oldMeta,
        newMeta,
      });
    }
  }
  return rows;
}
