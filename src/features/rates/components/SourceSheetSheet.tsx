import { useCallback, useEffect, useMemo } from 'react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { formatDateRange } from '@/lib/format';
import type { Id } from '@/types/common';
import { MatrixSkeleton, PriceMatrix } from '@/features/price-sheets/components/PriceMatrix';
import { useMatrixController } from '@/features/price-sheets/hooks/use-matrix-controller';
import { usePriceSheet } from '@/features/price-sheets/hooks/use-price-sheets';
import type { PriceSheetDetail } from '@/features/price-sheets/services/price-sheet-view.types';
import { buildCellFlags } from '@/features/price-sheets/utils/cell-flags';
import { cellKey } from '@/features/price-sheets/utils/draft-overlay';
import { matrixColumns, netFieldOf } from '@/features/price-sheets/utils/matrix-columns';

interface SourceSheetSheetProps {
  sheetId?: Id;
  /** Hàng/cột cần chọn sẵn (ô vừa bấm trong Kho giá). */
  focus?: { serviceItemId: Id; segmentId: Id };
  onOpenChange: (open: boolean) => void;
}

/** Bấm dòng Kho giá → ma trận chỉ đọc của bảng gốc (mọi vai trò xem được Kho giá). */
export function SourceSheetSheet({ sheetId, focus, onOpenChange }: SourceSheetSheetProps) {
  const sheet = usePriceSheet(sheetId);
  return (
    <Sheet open={!!sheetId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-[min(1080px,92vw)]">
        <SheetHeader className="border-b border-rule">
          <SheetTitle className="font-serif text-section">
            {sheet.data ? `${sheet.data.supplier.name} — ${sheet.data.season.name}` : 'Bảng giá gốc'}
          </SheetTitle>
          <SheetDescription asChild>
            <div className="flex flex-wrap items-center gap-2">
              {sheet.data && (
                <>
                  <span className="font-mono">
                    {sheet.data.contract.code} · v{sheet.data.sheet.version}
                  </span>
                  <StatusBadge entity="priceSheet" status={sheet.data.sheet.status} />
                  {sheet.data.sheet.effectiveFrom && sheet.data.sheet.effectiveTo && (
                    <span>
                      hiệu lực {formatDateRange(sheet.data.sheet.effectiveFrom, sheet.data.sheet.effectiveTo)}{' '}
                      · chỉ xem
                    </span>
                  )}
                </>
              )}
            </div>
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-auto p-4">
          {sheet.data ? <ReadOnlyMatrix detail={sheet.data} focus={focus} /> : <MatrixSkeleton />}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ReadOnlyMatrix({
  detail,
  focus,
}: {
  detail: PriceSheetDetail;
  focus?: SourceSheetSheetProps['focus'];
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
