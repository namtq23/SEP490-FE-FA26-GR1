import type { Id } from '@/types/common';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import { netPrice } from './cell-price';

/** Một dòng của DiffDialog (nhập Excel, dán khối, sao chép mùa ghi đè, so sánh phiên bản). */
export type DiffStatus = 'changed' | 'new' | 'unchanged' | 'error';

export interface DiffRow {
  /** Số dòng trong file (nhập Excel) hoặc thứ tự. */
  rowNumber: number;
  serviceItemId?: Id;
  serviceLabel: string;
  segmentId?: Id;
  segmentLabel: string;
  status: DiffStatus;
  error?: string;
  oldNet: number | null;
  newNet: number | null;
  oldMeta?: string | null;
  newMeta?: string | null;
  patch?: PriceCellPatch;
}

export interface DiffCounts {
  changed: number;
  new: number;
  unchanged: number;
  error: number;
}

const FIELDS = ['commonPrice', 'offerPrice', 'singleSupplement', 'extraKmPrice', 'note'] as const;

function samePatch(cell: PriceCell, patch: PriceCellPatch): boolean {
  const fieldsEqual = FIELDS.every((f) => patch[f] === undefined || (patch[f] ?? null) === (cell[f] ?? null));
  const focEqual =
    patch.focPolicy === undefined ||
    JSON.stringify(patch.focPolicy ?? null) === JSON.stringify(cell.focPolicy ?? null);
  return fieldsEqual && focEqual;
}

/** Phân loại một patch so với ô hiện có: mới (ô chưa có giá) / thay đổi / không đổi. */
export function classifyPatch(
  existing: PriceCell | undefined,
  patch: PriceCellPatch,
): Exclude<DiffStatus, 'error'> {
  if (!existing || netPrice(existing) === null) {
    return netPrice({ commonPrice: patch.commonPrice ?? null, offerPrice: patch.offerPrice ?? null }) === null
      ? 'unchanged'
      : 'new';
  }
  return samePatch(existing, patch) ? 'unchanged' : 'changed';
}

/** NET sau khi áp patch lên ô (để hiện cột "Mới"). */
export function netAfter(existing: PriceCell | undefined, patch: PriceCellPatch): number | null {
  return netPrice({
    commonPrice: patch.commonPrice !== undefined ? patch.commonPrice : (existing?.commonPrice ?? null),
    offerPrice: patch.offerPrice !== undefined ? patch.offerPrice : (existing?.offerPrice ?? null),
  });
}

/** Diff các patch (sao chép mùa, dán khối) với ô hiện có. */
export function diffPatches(
  cells: PriceCell[],
  patches: PriceCellPatch[],
  label: (serviceItemId: Id, segmentId: Id) => { service: string; segment: string },
): DiffRow[] {
  const byKey = new Map(cells.map((c) => [`${c.serviceItemId}:${c.segmentId}`, c]));
  return patches.map((patch, i) => {
    const existing = byKey.get(`${patch.serviceItemId}:${patch.segmentId}`);
    const names = label(patch.serviceItemId, patch.segmentId);
    return {
      rowNumber: i + 1,
      serviceItemId: patch.serviceItemId,
      serviceLabel: names.service,
      segmentId: patch.segmentId,
      segmentLabel: names.segment,
      status: classifyPatch(existing, patch),
      oldNet: netPrice(existing),
      newNet: netAfter(existing, patch),
      patch,
    };
  });
}

export function countDiff(rows: DiffRow[]): DiffCounts {
  return rows.reduce<DiffCounts>((acc, r) => ({ ...acc, [r.status]: acc[r.status] + 1 }), {
    changed: 0,
    new: 0,
    unchanged: 0,
    error: 0,
  });
}

/** Thứ tự hiển thị: dòng lỗi lên đầu, rồi thay đổi, mới, không đổi. */
export function sortDiffRows(rows: DiffRow[]): DiffRow[] {
  const order: Record<DiffStatus, number> = { error: 0, changed: 1, new: 2, unchanged: 3 };
  return [...rows].sort((a, b) => order[a.status] - order[b.status] || a.rowNumber - b.rowNumber);
}
