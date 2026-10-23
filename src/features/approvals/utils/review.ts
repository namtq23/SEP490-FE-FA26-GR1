import { intersectRange } from '@/lib/dates';
import { formatNumber, formatSignedPercent } from '@/lib/format';
import type { ISODate, ISODateTime } from '@/types/common';
import type { PriceSheetDetail } from '@/features/price-sheets/services/price-sheet-view.types';
import type { CellFlags } from '@/features/price-sheets/utils/cell-flags';
import { cellKey } from '@/features/price-sheets/utils/draft-overlay';
import type { MatrixColumn } from '@/features/price-sheets/utils/matrix-columns';

/** Thời gian chờ duyệt: "20 phút", "1 giờ 07 phút", "2 giờ", "3 ngày". */
export function formatWaiting(from: ISODateTime | undefined, nowMs: number): string {
  if (!from) return '—';
  const minutes = Math.max(0, Math.floor((nowMs - new Date(from).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest ? `${hours} giờ ${String(rest).padStart(2, '0')} phút` : `${hours} giờ`;
  }
  return `${Math.floor(hours / 24)} ngày`;
}

/** Hiệu lực mặc định khi duyệt = HĐ ∩ mùa (chỉ sửa trong khoảng đó). */
export function defaultEffectiveRange(
  detail: Pick<PriceSheetDetail, 'contract' | 'season'>,
): { from: ISODate; to: ISODate } | null {
  return intersectRange(
    detail.contract.validFrom,
    detail.contract.validTo,
    detail.season.startDate,
    detail.season.endDate,
  );
}

export type EffectiveCheck = { ok: true } | { ok: false; message: string };

export function checkEffectiveRange(
  from: ISODate,
  to: ISODate,
  bounds: { from: ISODate; to: ISODate },
): EffectiveCheck {
  if (!from || !to) return { ok: false, message: 'Chọn ngày bắt đầu và kết thúc hiệu lực' };
  if (to < from) return { ok: false, message: 'Ngày kết thúc phải sau ngày bắt đầu' };
  if (from < bounds.from || to > bounds.to)
    return { ok: false, message: 'Hiệu lực phải nằm trong khoảng HĐ ∩ mùa' };
  return { ok: true };
}

export interface ConflictItem {
  key: string;
  row: number;
  col: number;
  label: string;
  text: string;
}

/** Danh sách ô lệch bất thường cho banner (vị trí theo cột con đang hiện của lưới) — banner "1 ô lệch bất thường — Ocean Suite × Âu–Mỹ–Úc +24% so với …". */
export function conflictItems(
  detail: Pick<PriceSheetDetail, 'items' | 'previous'>,
  columns: MatrixColumn[],
  flags: Map<string, CellFlags>,
): ConflictItem[] {
  const out: ConflictItem[] = [];
  detail.items.forEach((item, row) =>
    columns.forEach((column, col) => {
      // Cờ lệch là của cả ô nên chỉ lấy một lần ở cột con đầu của phân khúc, khỏi đếm đôi GC và Offer.
      if (!column.groupStart) return;
      const seg = column.segment;
      const f = flags.get(cellKey(item.id, seg.id));
      if (!f || (!f.deviation && f.offerAbove === undefined)) return;
      const text = f.deviation
        ? `${formatSignedPercent(f.deviation.pct, 0)} so với ${detail.previous?.season.name ?? 'mùa trước'}`
        : `offer cao hơn giá chung ${formatNumber(f.offerAbove ?? 0, 0)}%`;
      out.push({ key: cellKey(item.id, seg.id), row, col, label: `${item.name} × ${seg.name}`, text });
    }),
  );
  return out;
}
