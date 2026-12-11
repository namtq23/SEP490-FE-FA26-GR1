import type { Id } from '@/types/common';
import type { PriceCell, PriceCellPatch, PriceSheet } from '../services/price-sheet.types';

/**
 * Bản nháp cục bộ của Trình nhập: phần sửa chưa lưu đè lên ô đã lưu, tự lưu sau 2 giây
 * (EXPERIENCE › SaveIndicator). Hàm thuần để test.
 */
export type DraftMap = Record<string, PriceCellPatch>;

export const PATCH_FIELDS = [
  'commonPrice',
  'offerPrice',
  'singleSupplement',
  'focPolicy',
  'extraKmPrice',
  'vehicleTypeId',
  'note',
] as const;

export const cellKey = (serviceItemId: Id, segmentId: Id) => `${serviceItemId}:${segmentId}`;

/** Ô hiển thị = ô đã lưu + phần sửa chưa lưu. Không có cả hai → undefined. */
export function mergeCell(
  sheet: Pick<PriceSheet, 'id' | 'currency'>,
  saved: PriceCell | undefined,
  draft: PriceCellPatch | undefined,
): PriceCell | undefined {
  if (!draft) return saved;
  const base: PriceCell = saved ?? {
    id: `draft:${cellKey(draft.serviceItemId, draft.segmentId)}`,
    sheetId: sheet.id,
    serviceItemId: draft.serviceItemId,
    segmentId: draft.segmentId,
    currency: sheet.currency,
    commonPrice: null,
    offerPrice: null,
    singleSupplement: null,
    focPolicy: null,
    extraKmPrice: null,
  };
  const next: PriceCell = { ...base };
  for (const f of PATCH_FIELDS) {
    if (draft[f] !== undefined) Object.assign(next, { [f]: draft[f] });
  }
  return next;
}

/** Gộp patch mới vào nháp (trường của patch sau ghi đè). */
export function addToDraft(draft: DraftMap, patch: PriceCellPatch): DraftMap {
  const key = cellKey(patch.serviceItemId, patch.segmentId);
  return { ...draft, [key]: { ...draft[key], ...patch } };
}

/** Bỏ khỏi nháp các patch vừa lưu xong; giữ patch đã sửa tiếp trong lúc đang lưu. */
export function settleDraft(draft: DraftMap, saved: DraftMap): DraftMap {
  const next: DraftMap = {};
  for (const [key, patch] of Object.entries(draft)) {
    if (saved[key] !== patch) next[key] = patch;
  }
  return next;
}

/** Patch đảo ngược (Hoàn tác): giá trị trước khi áp của đúng các trường bị đổi. */
export function inversePatches(
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined,
  patches: PriceCellPatch[],
): PriceCellPatch[] {
  return patches.map((p) => {
    const before = cellAt(p.serviceItemId, p.segmentId);
    const inverse: PriceCellPatch = { serviceItemId: p.serviceItemId, segmentId: p.segmentId };
    for (const f of PATCH_FIELDS) {
      if (p[f] === undefined) continue;
      const prev = before?.[f];
      Object.assign(inverse, { [f]: f === 'note' ? (prev ?? '') : (prev ?? null) });
    }
    return inverse;
  });
}

/** Xoá giá (phím Delete): bỏ giá chung + offer của ô. */
export function clearPatch(serviceItemId: Id, segmentId: Id): PriceCellPatch {
  return { serviceItemId, segmentId, commonPrice: null, offerPrice: null };
}
