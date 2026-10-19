import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { netPrice } from './cell-price';
import { cellKey } from './draft-overlay';
import type { DiffRow } from './sheet-diff';

type DetailCells = Pick<PriceSheetDetail, 'items' | 'segments' | 'cells'>;

/**
 * So sánh hai phiên bản (VersionHistory → DiffDialog chỉ đọc): theo từng (mục dịch vụ × phân khúc)
 * của bản mới; NET cũ → mới. Mục chỉ có ở bản cũ được thêm cuối.
 */
export function versionDiff(older: DetailCells, newer: DetailCells): DiffRow[] {
  const oldByKey = new Map(older.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]));
  const newByKey = new Map(newer.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]));
  const items = [...newer.items, ...older.items.filter((o) => !newer.items.some((n) => n.id === o.id))];
  const rows: DiffRow[] = [];
  for (const item of items) {
    for (const seg of newer.segments) {
      const key = cellKey(item.id, seg.id);
      const before = netPrice(oldByKey.get(key));
      const after = netPrice(newByKey.get(key));
      if (before === null && after === null) continue;
      rows.push({
        rowNumber: rows.length + 1,
        serviceItemId: item.id,
        serviceLabel: item.name,
        segmentId: seg.id,
        segmentLabel: seg.name,
        status: before === null ? 'new' : before === after ? 'unchanged' : 'changed',
        oldNet: before,
        newNet: after,
      });
    }
  }
  return rows;
}
