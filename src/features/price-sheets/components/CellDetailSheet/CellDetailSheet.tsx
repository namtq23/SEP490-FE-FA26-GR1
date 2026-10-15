import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { Currency } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { PriceCell, PriceCellPatch } from '../../services/price-sheet.types';
import { unitLabel } from '../../utils/cell-display';
import { CellDetailForm } from './CellDetailForm';

interface CellDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: ServiceItem;
  segment?: MarketSegment;
  cell?: PriceCell;
  currency: Currency;
  /** Cùng ô mùa trước, để đối chiếu. */
  previous?: { seasonName: string; net: number | null };
  readOnly: boolean;
  /** `next` = Ctrl+Enter: lưu rồi sang ô phải. */
  onSave: (patch: PriceCellPatch, next: boolean) => void;
}

/** Ngăn chi tiết ô (Shift+Enter): Sheet hẹp 400px, trường theo loại dịch vụ (EXPERIENCE › CellDetailSheet). */
export function CellDetailSheet(p: CellDetailSheetProps) {
  return (
    <Sheet open={p.open} onOpenChange={p.onOpenChange}>
      <SheetContent size="narrow" className="gap-0">
        {p.item && p.segment && (
          <>
            <SheetHeader className="border-b border-rule">
              <SheetTitle className="font-serif text-section">
                {p.item.name} × {p.segment.name}
              </SheetTitle>
              <SheetDescription>
                {unitLabel(p.item.type, p.currency)}
                {p.readOnly ? ' · chỉ xem' : ' · Ctrl+Enter lưu rồi sang ô phải'}
              </SheetDescription>
            </SheetHeader>
            <CellDetailForm
              key={`${p.item.id}:${p.segment.id}`}
              item={p.item}
              cell={p.cell}
              currency={p.currency}
              previous={p.previous}
              readOnly={p.readOnly}
              onCancel={() => p.onOpenChange(false)}
              onSave={(patch, next) =>
                p.onSave({ ...patch, serviceItemId: p.item!.id, segmentId: p.segment!.id }, next)
              }
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
