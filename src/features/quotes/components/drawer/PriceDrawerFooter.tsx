import { ArrowLeftRight, Plus } from 'lucide-react';
import { DisabledReason } from '@/components/common/DisabledReason';
import { Button } from '@/components/ui/button';
import type { RateEntry } from '@/features/rates/services/rate.types';
import { compareBlockReason, MAX_COMPARE } from '@/features/rates/utils/rate-compare';
import { shortSupplier } from './rate-display';

interface PriceDrawerFooterProps {
  dayNo: number;
  selected: RateEntry[];
  busy: boolean;
  tooManyHotels: boolean;
  comparing: boolean;
  onCompare: () => void;
  onAdd: () => void;
}

/** Cùng luật với Kho giá: 2–3 mục cùng loại. */
function compareBlock(selected: RateEntry[]): string | null {
  if (selected.length > MAX_COMPARE) return `So sánh tối đa ${MAX_COMPARE} mục`;
  return compareBlockReason(selected);
}

/** Chân dính kẻ trên rule-strong: "Đã chọn n · Furama · Novotel" · So sánh · Thêm vào Ngày n. */
export function PriceDrawerFooter({
  dayNo,
  selected,
  busy,
  tooManyHotels,
  comparing,
  onCompare,
  onAdd,
}: PriceDrawerFooterProps) {
  const block = compareBlock(selected);
  const names = [...new Set(selected.map((e) => shortSupplier(e.supplierName)))].join(' · ');
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-rule-strong bg-sheet px-5 py-3">
      <p className="min-w-0 flex-1 truncate text-body" aria-live="polite">
        <span className="font-semibold">Đã chọn {selected.length}</span>
        {names && <span className="ml-2 text-caption text-ink-3">{names}</span>}
        {tooManyHotels && (
          <span className="block text-caption text-danger">
            Tối đa 3 phương án khách sạn mỗi đêm — bỏ bớt khách sạn.
          </span>
        )}
      </p>
      {!comparing && (
        <DisabledReason reason={block}>
          <Button variant="outline" onClick={onCompare} disabled={!!block}>
            <ArrowLeftRight aria-hidden /> So sánh
          </Button>
        </DisabledReason>
      )}
      <Button onClick={onAdd} disabled={!selected.length || busy || tooManyHotels}>
        <Plus aria-hidden /> Thêm vào Ngày {dayNo}
      </Button>
    </div>
  );
}
