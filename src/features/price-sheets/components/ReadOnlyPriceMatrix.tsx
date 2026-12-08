import { useCallback, useEffect, useMemo } from 'react';
import type { Id } from '@/types/common';
import { useMatrixController } from '../hooks/use-matrix-controller';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import { buildCellFlags } from '../utils/cell-flags';
import { cellKey } from '../utils/draft-overlay';
import { matrixColumns, netFieldOf } from '../utils/matrix-columns';
import { PriceMatrix } from './PriceMatrix';

/** Ma trận chỉ đọc của một bảng giá gốc — dùng ở Kho giá (SourceSheetSheet) và tab "So sánh" khi tạo bảng mới. */
export function ReadOnlyPriceMatrix({
  detail,
  focus,
}: {
  detail: PriceSheetDetail;
  /** Hàng/cột cần chọn sẵn (ô vừa bấm trong Kho giá). */
  focus?: { serviceItemId: Id; segmentId: Id };
}) {
  const byKey = useMemo(
    () => new Map(detail.cells.map((c) => [cellKey(c.serviceItemId, c.segmentId), c])),
    [detail.cells],
  );
  const cellAt = useCallback((i: Id, s: Id) => byKey.get(cellKey(i, s)), [byKey]);
  const flags = useMemo(() => buildCellFlags(detail.cells, detail.previous?.cells ?? []), [detail]);
  const columns = useMemo(() => matrixColumns(detail.segments), [detail.segments]);
  const ctrl = useMatrixController({
    items: detail.items,
    columns,
    currency: detail.sheet.currency,
    cellAt,
    editable: false,
  });
  const row = focus ? detail.items.findIndex((i) => i.id === focus.serviceItemId) : -1;
  // Nhảy tới cột con đang giữ giá NET của ô vừa bấm trong Kho giá.
  const field = focus ? netFieldOf(cellAt(focus.serviceItemId, focus.segmentId)) : null;
  const col = focus
    ? columns.findIndex((c) => c.segment.id === focus.segmentId && c.field === field)
    : -1;
  const { dispatch } = ctrl;
  // Chọn sẵn ô vừa bấm trong Kho giá (khi mở).
  useEffect(() => {
    if (row >= 0 && col >= 0) dispatch({ type: 'goto', pos: { row, col } });
  }, [row, col, dispatch]);
  return (
    <PriceMatrix
      label={`Ma trận giá ${detail.supplier.name} — ${detail.season.name} (chỉ đọc)`}
      items={detail.items}
      columns={columns}
      serviceType={detail.sheet.serviceType}
      currency={detail.sheet.currency}
      cellAt={cellAt}
      flags={flags}
      previousSeasonName={detail.previous?.season.name}
      ctrl={ctrl}
      locked
    />
  );
}
