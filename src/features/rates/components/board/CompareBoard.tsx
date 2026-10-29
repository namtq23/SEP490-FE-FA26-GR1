import { Check } from 'lucide-react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatDate, formatNumber } from '@/lib/format';
import type { Id, ISODate } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import { useBoardColumns } from '../../hooks/use-compare-board';
import { MAX_BOARD, sameType, type CompareItem } from '../../utils/compare-board';
import { AddToQuoteDialog } from './AddToQuoteDialog';
import { BoardCards } from './BoardCards';
import { BoardTable } from './BoardTable';

interface CompareBoardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CompareItem[];
  useDate: ISODate;
  segments: MarketSegment[];
  /** Phân khúc mặc định (đang lọc ở trang); bỏ trống = phân khúc đầu. */
  defaultSegmentId?: Id;
  exchangeRate: number;
  onRemove: (serviceItemId: Id) => void;
  onPeek: (item: CompareItem, segmentId: Id) => void;
  /** Sale (quyền sửa báo giá) mới thấy "Thêm vào báo giá…". */
  canAdd: boolean;
}

/** Bảng so sánh Kho giá (CAP-20): ≤4 mục; cùng loại so theo dòng, khác loại hiện thẻ. */
export function CompareBoard(p: CompareBoardProps) {
  const [picked, setPicked] = useState<Id | null>(null);
  const segmentId =
    picked ?? (p.defaultSegmentId === 'all' ? undefined : p.defaultSegmentId) ?? p.segments[0]?.id;
  const segment = p.segments.find((s) => s.id === segmentId);
  const board = useBoardColumns(p.items, p.useDate, segmentId);
  const [adding, setAdding] = useState<CompareItem | null>(null);
  const segmentName = (id: Id) => p.segments.find((s) => s.id === id)?.name ?? '';
  const common = {
    columns: board.columns,
    exchangeRate: p.exchangeRate,
    segmentName: segment?.name ?? '',
    onRemove: p.onRemove,
    onPeek: (item: CompareItem) => segmentId && p.onPeek(item, segmentId),
    onAdd: p.canAdd ? setAdding : undefined,
  };
  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-4rem)] overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-section">
            So sánh ({p.items.length}/{MAX_BOARD})
          </DialogTitle>
          <DialogDescription>
            Ngày dùng {formatDate(p.useDate)} · tỷ giá tham khảo {formatNumber(p.exchangeRate)} · bỏ mục ngay
            trong bảng
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-caption text-ink-3">Phân khúc</span>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={segmentId}
            onValueChange={(v) => v && setPicked(v)}
            aria-label="Phân khúc để so giá"
          >
            {p.segments.map((s) => (
              <ToggleGroupItem key={s.id} value={s.id} className="px-3">
                {s.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        {board.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : sameType(p.items) ? (
          <BoardTable {...common} />
        ) : (
          <>
            <p className="text-caption text-ink-3">
              Các mục khác loại dịch vụ — hiện dạng thẻ, không so theo dòng.
            </p>
            <BoardCards {...common} />
          </>
        )}
        {sameType(p.items) && (
          <p className="inline-flex items-center gap-1.5 text-caption text-ink-3">
            <Check aria-hidden className="size-3.5 text-primary" />
            Tốt nhất mỗi dòng in đậm: giá thấp nhất (chỉ giá còn hiệu lực), FOC nhiều hơn, hạng sao và điểm
            khảo sát cao hơn
          </p>
        )}
        <AddToQuoteDialog
          item={adding}
          entries={board.entries}
          useDate={p.useDate}
          segmentName={segmentName}
          onOpenChange={(o) => !o && setAdding(null)}
        />
      </DialogContent>
    </Dialog>
  );
}
