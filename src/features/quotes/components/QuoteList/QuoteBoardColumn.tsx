import { useDroppable } from '@dnd-kit/core';
import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/lib/utils';
import type { QuotationRow } from '../../services/quotation.service';
import type { QuotationStatus } from '../../services/quotation.types';
import { QuoteBoardCard } from './QuoteBoardCard';

interface QuoteBoardColumnProps {
  status: QuotationStatus;
  rows: QuotationRow[];
  floorPct: number | null;
  showOwner: boolean;
}

/** Một cột của "Bảng tiến trình" = một trạng thái báo giá thật. */
export function QuoteBoardColumn({ status, rows, floorPct, showOwner }: QuoteBoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className="flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border border-rule bg-sheet-2">
      <div className="flex items-center justify-between border-b border-rule bg-sheet px-3 py-2.5">
        <StatusBadge entity="quotation" status={status} />
        <span className="num rounded-full bg-sheet-2 px-2 py-0.5 text-caption text-ink-3">
          {rows.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-32 flex-1 flex-col gap-2.5 border-2 border-dashed border-transparent p-2.5',
          isOver && 'border-ink-3/40 bg-sheet',
        )}
      >
        {rows.length === 0 ? (
          <p className="px-1 py-6 text-center text-caption text-ink-3">Không có báo giá</p>
        ) : (
          rows.map((row) => (
            <QuoteBoardCard key={row.quote.id} row={row} floorPct={floorPct} showOwner={showOwner} />
          ))
        )}
      </div>
    </div>
  );
}
