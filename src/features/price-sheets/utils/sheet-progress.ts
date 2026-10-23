import type { Id } from '@/types/common';
import type { PriceCell } from '../services/price-sheet.types';
import { hasPrice, netPrice } from './cell-price';
import { columnValue, type MatrixColumn } from './matrix-columns';

export interface SheetProgress {
  filled: number;
  total: number;
  /** 0–100. */
  pct: number;
  missing: { serviceItemId: Id; segmentId: Id }[];
}

/** Tiến độ bảng giá = số ô có giá / tổng ô (mục dịch vụ × phân khúc). */
export function sheetProgress(cells: PriceCell[], serviceItemIds: Id[], segmentIds: Id[]): SheetProgress {
  const byKey = new Map(cells.map((c) => [`${c.serviceItemId}:${c.segmentId}`, c]));
  const missing: SheetProgress['missing'] = [];
  let filled = 0;
  for (const serviceItemId of serviceItemIds) {
    for (const segmentId of segmentIds) {
      if (hasPrice(byKey.get(`${serviceItemId}:${segmentId}`))) filled += 1;
      else missing.push({ serviceItemId, segmentId });
    }
  }
  const total = serviceItemIds.length * segmentIds.length;
  return { filled, total, pct: total > 0 ? Math.round((filled / total) * 100) : 0, missing };
}

export interface SigmaSummary {
  count: number;
  sum: number;
  min: number | null;
  max: number | null;
}

/** Thanh Σ: tổng, min, max của vùng chọn (chỉ ô có giá). */
export function sigmaOf(cells: (PriceCell | undefined)[]): SigmaSummary {
  const values = cells.map((c) => netPrice(c)).filter((v): v is number => v !== null);
  return {
    count: cells.length,
    sum: values.reduce((s, v) => s + v, 0),
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
  };
}

/** Σ của các giá đã lấy sẵn (dùng cho vùng chọn theo cột con GC/Offer). */
export function sigmaOfValues(values: (number | null)[]): SigmaSummary {
  const nums = values.filter((v): v is number => v !== null);
  return {
    count: values.length,
    sum: nums.reduce((s, v) => s + v, 0),
    min: nums.length ? Math.min(...nums) : null,
    max: nums.length ? Math.max(...nums) : null,
  };
}

/**
 * Σ của vùng chọn chữ nhật: hàng = mục dịch vụ, cột = cột con (phân khúc × GC/Offer).
 * Cộng đúng giá của từng cột con đang chọn, không phải NET của cả ô.
 */
export function rangeSigma(
  range: { r0: number; r1: number; c0: number; c1: number },
  itemIds: Id[],
  columns: MatrixColumn[],
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined,
): SigmaSummary {
  const values: (number | null)[] = [];
  for (let r = range.r0; r <= range.r1; r += 1) {
    for (let c = range.c0; c <= range.c1; c += 1) {
      const itemId = itemIds[r];
      const column = columns[c];
      if (itemId !== undefined && column !== undefined)
        values.push(columnValue(cellAt(itemId, column.segment.id), column.field));
    }
  }
  return sigmaOfValues(values);
}

/** Ô trống kế tiếp sau ô đang chọn (theo thứ tự đọc, quay vòng) — bước "Nhập giá x/y". */
export function nextEmptyPos(
  from: { row: number; col: number },
  rows: number,
  cols: number,
  isEmpty: (row: number, col: number) => boolean,
): { row: number; col: number } | null {
  const total = rows * cols;
  const start = from.row * cols + from.col;
  for (let step = 1; step <= total; step += 1) {
    const index = (start + step) % total;
    const row = Math.floor(index / cols);
    const col = index % cols;
    if (isEmpty(row, col)) return { row, col };
  }
  return null;
}
