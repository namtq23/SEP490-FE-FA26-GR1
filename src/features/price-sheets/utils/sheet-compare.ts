import type { Id } from '@/types/common';
import { cheapestIndices } from '@/features/rates/utils/rate-compare';
import { cellKey } from './draft-overlay';
import { netPrice } from './cell-price';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';

/** Một cột: một ô giá (hạng phòng/dịch vụ × phân khúc) có giá ở ít nhất một bảng đang so. */
export interface CompareColumn {
  serviceItemId: Id;
  segmentId: Id;
  serviceLabel: string;
  segmentLabel: string;
}

/** Một dòng: một bảng giá đã chọn, kèm NET từng cột + % chênh so với bảng mốc. */
export interface CompareSheetRow {
  sheetId: Id;
  label: string;
  sublabel: string;
  isBaseline: boolean;
  cells: { net: number | null; deltaPct: number | null }[];
}

export interface SheetCompare {
  columns: CompareColumn[];
  rows: CompareSheetRow[];
  /** Với mỗi cột, chỉ số (các) dòng rẻ nhất trong `rows` (≥2 giá trị mới đánh dấu, hoà thì tất cả). */
  cheapest: number[][];
}

/**
 * So sánh nhiều bảng giá cùng NCC: dòng = từng bảng giá, cột = dịch vụ × phân khúc. NET lấy bằng
 * `netPrice()` (offer nếu có, ngược lại giá chung) — không viết lại logic giá.
 */
export function buildSheetCompare(details: PriceSheetDetail[], baselineId: Id): SheetCompare {
  const baseline = details.find((d) => d.sheet.id === baselineId) ?? details[0];
  const columns: CompareColumn[] = [];
  const seen = new Set<string>();
  const order = [...(baseline ? [baseline] : []), ...details.filter((d) => d !== baseline)];
  for (const detail of order) {
    for (const item of detail.items) {
      for (const segment of detail.segments) {
        const key = cellKey(item.id, segment.id);
        if (seen.has(key)) continue;
        const cell = detail.cells.find((c) => cellKey(c.serviceItemId, c.segmentId) === key);
        if (netPrice(cell) === null) continue;
        seen.add(key);
        columns.push({
          serviceItemId: item.id,
          segmentId: segment.id,
          serviceLabel: item.name,
          segmentLabel: segment.name,
        });
      }
    }
  }

  const rows: CompareSheetRow[] = details.map((detail) => {
    const byKey = new Map(detail.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]));
    const baselineByKey = baseline
      ? new Map(baseline.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c]))
      : undefined;
    const cells = columns.map((col) => {
      const key = cellKey(col.serviceItemId, col.segmentId);
      const net = netPrice(byKey.get(key));
      const baseNet = detail.sheet.id === baselineId ? null : netPrice(baselineByKey?.get(key));
      const deltaPct =
        detail.sheet.id === baselineId || net === null || baseNet === null
          ? null
          : ((net - baseNet) / baseNet) * 100;
      return { net, deltaPct };
    });
    return {
      sheetId: detail.sheet.id,
      label: `v${detail.sheet.version} · ${detail.season.name}`,
      sublabel: `${detail.contract.code}${detail.addendum ? ` · ${detail.addendum.number}` : ''}`,
      isBaseline: detail.sheet.id === baselineId,
      cells,
    };
  });

  const cheapest = columns.map((_, colIndex) => cheapestIndices(rows.map((r) => r.cells[colIndex].net)));

  return { columns, rows, cheapest };
}
