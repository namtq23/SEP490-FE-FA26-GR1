import type { Id } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';

/**
 * Cột của ma trận giá: mỗi phân khúc tách sẵn hai cột con **GC** (giá chung) và **Offer** (giá ưu đãi),
 * gõ trực tiếp vào từng cột — không phải chuyển "cột giá đang nhập" như trước. Người nhập có thể bỏ
 * (ẩn) bớt cột con / phân khúc / hàng cho đỡ rối; ẩn chỉ đổi cách xem, không xoá giá đã nhập.
 */
export type MatrixField = 'commonPrice' | 'offerPrice';

export const MATRIX_FIELDS: { field: MatrixField; label: string; title: string }[] = [
  { field: 'commonPrice', label: 'GC', title: 'Giá chung' },
  { field: 'offerPrice', label: 'Offer', title: 'Giá offer' },
];

const FIELD = (field: MatrixField) => MATRIX_FIELDS.find((f) => f.field === field)!;

/** Nhãn ngắn trong tiêu đề cột ("GC", "Offer"). */
export const fieldLabel = (field: MatrixField): string => FIELD(field).label;
/** Nhãn đầy đủ cho tooltip / nhãn ARIA ("Giá chung", "Giá offer"). */
export const fieldTitle = (field: MatrixField): string => FIELD(field).title;

export interface MatrixColumn {
  segment: MarketSegment;
  field: MatrixField;
  /** Cột con đầu của phân khúc — vẽ viền đậm để tách nhóm. */
  groupStart: boolean;
}

/** Khoá cột con đang ẩn. */
export const columnKey = (segmentId: Id, field: MatrixField) => `${segmentId}:${field}`;

export interface HiddenMatrix {
  /** Khoá `segmentId:field` của các cột con bị ẩn. */
  columns: ReadonlySet<string>;
  /** Id mục dịch vụ (hàng) bị ẩn. */
  rows: ReadonlySet<Id>;
}

export const NO_HIDDEN: HiddenMatrix = { columns: new Set(), rows: new Set() };

/** Phân khúc × {GC, Offer} → cột của lưới, bỏ các cột con đang ẩn. */
export function matrixColumns(segments: MarketSegment[], hidden: HiddenMatrix = NO_HIDDEN): MatrixColumn[] {
  const out: MatrixColumn[] = [];
  for (const segment of segments) {
    let groupStart = true;
    for (const { field } of MATRIX_FIELDS) {
      if (hidden.columns.has(columnKey(segment.id, field))) continue;
      out.push({ segment, field, groupStart });
      groupStart = false;
    }
  }
  return out;
}

/** Tiêu đề cấp 1: tên phân khúc trải trên các cột con còn hiện. */
export function columnGroups(columns: MatrixColumn[]): { segment: MarketSegment; span: number }[] {
  const out: { segment: MarketSegment; span: number }[] = [];
  for (const col of columns) {
    const last = out[out.length - 1];
    if (last && last.segment.id === col.segment.id) last.span += 1;
    else out.push({ segment: col.segment, span: 1 });
  }
  return out;
}

const withColumns = (hidden: HiddenMatrix, keys: string[]): HiddenMatrix => ({
  columns: new Set([...hidden.columns, ...keys]),
  rows: hidden.rows,
});

/** Ẩn một cột con; luôn chừa lại ít nhất một cột nên lần ẩn cuối bị bỏ qua. */
export function hideColumn(hidden: HiddenMatrix, col: MatrixColumn, shown: number): HiddenMatrix {
  if (shown <= 1) return hidden;
  return withColumns(hidden, [columnKey(col.segment.id, col.field)]);
}

/** Ẩn cả phân khúc (cả GC lẫn Offer) — chừa lại ít nhất một cột. */
export function hideSegment(hidden: HiddenMatrix, segmentId: Id, columns: MatrixColumn[]): HiddenMatrix {
  const keys = columns
    .filter((c) => c.segment.id === segmentId)
    .map((c) => columnKey(c.segment.id, c.field));
  if (keys.length === 0 || columns.length - keys.length < 1) return hidden;
  return withColumns(hidden, keys);
}

/** Ẩn một hàng — chừa lại ít nhất một hàng. */
export function hideRow(hidden: HiddenMatrix, itemId: Id, shown: number): HiddenMatrix {
  if (shown <= 1) return hidden;
  return { columns: hidden.columns, rows: new Set([...hidden.rows, itemId]) };
}

export const hiddenCount = (hidden: HiddenMatrix): number => hidden.columns.size + hidden.rows.size;

/** Giá của đúng cột con (GC hay Offer), không phải NET. */
export function columnValue(cell: PriceCell | undefined, field: MatrixField): number | null {
  const value = cell?.[field] ?? null;
  return value !== null && value > 0 ? value : null;
}

/**
 * Cột con đang giữ giá NET của ô: offer nếu đã có, ngược lại giá chung. Cờ lệch và ô chọn "gắn khi
 * trả về" là của cả ô nên chỉ vẽ ở cột này, tránh đếm/gắn hai lần trên cùng một ô.
 */
export function netFieldOf(cell: Pick<PriceCell, 'offerPrice'> | undefined): MatrixField {
  return cell?.offerPrice != null && cell.offerPrice > 0 ? 'offerPrice' : 'commonPrice';
}

/** Patch khi gõ vào một cột con — chỉ đụng trường của cột đó. */
export function columnPatch(
  serviceItemId: Id,
  segmentId: Id,
  field: MatrixField,
  value: number | null,
): PriceCellPatch {
  return { serviceItemId, segmentId, [field]: value };
}
