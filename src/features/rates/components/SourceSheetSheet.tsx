import { StatusBadge } from '@/components/common/StatusBadge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { formatDateRange } from '@/lib/format';
import type { Id } from '@/types/common';
import { MatrixSkeleton } from '@/features/price-sheets/components/PriceMatrix';
import { ReadOnlyPriceMatrix } from '@/features/price-sheets/components/ReadOnlyPriceMatrix';
import { usePriceSheet } from '@/features/price-sheets/hooks/use-price-sheets';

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
          {sheet.data ? <ReadOnlyPriceMatrix detail={sheet.data} focus={focus} /> : <MatrixSkeleton />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
