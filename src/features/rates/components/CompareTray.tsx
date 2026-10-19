import { GitCompare, X } from 'lucide-react';
import { DisabledReason } from '@/components/common/DisabledReason';
import { Button } from '@/components/ui/button';
import type { Id } from '@/types/common';
import { MAX_BOARD, sameType, type CompareItem } from '../utils/compare-board';

interface CompareTrayProps {
  items: CompareItem[];
  onRemove: (serviceItemId: Id) => void;
  onClear: () => void;
  onCompare: () => void;
}

/** Khay so sánh dính đáy (compare-tray): chip mục đã chọn (×) + "So sánh (2/4)". */
export function CompareTray({ items, onRemove, onClear, onCompare }: CompareTrayProps) {
  if (items.length === 0) return null;
  const reason = items.length < 2 ? 'Chọn ít nhất 2 mục để so sánh' : null;
  return (
    <div
      role="region"
      aria-label="Khay so sánh"
      className="sticky bottom-0 z-20 -mx-page-x mt-auto flex min-h-14 flex-wrap items-center gap-3 border-t border-rule-strong bg-sheet px-page-x py-2 shadow-lg"
    >
      <span className="font-serif text-body font-semibold text-ink">
        So sánh ({items.length}/{MAX_BOARD})
      </span>
      <ul className="flex flex-1 flex-wrap gap-2">
        {items.map((i) => (
          <li
            key={i.serviceItemId}
            className="inline-flex items-center gap-1 rounded-sm border border-primary bg-primary-wash px-2 py-1 text-caption text-primary-ink"
          >
            {i.supplierName} · {i.serviceName}
            <button
              type="button"
              aria-label={`Bỏ ${i.supplierName} · ${i.serviceName}`}
              className="rounded-sm hover:bg-sheet"
              onClick={() => onRemove(i.serviceItemId)}
            >
              <X aria-hidden className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      {!sameType(items) && <span className="text-caption text-ink-3">Khác loại → so dạng thẻ</span>}
      <Button variant="ghost" size="sm" onClick={onClear}>
        Bỏ chọn
      </Button>
      <DisabledReason reason={reason}>
        <Button size="sm" disabled={!!reason} onClick={onCompare}>
          <GitCompare aria-hidden />
          So sánh
        </Button>
      </DisabledReason>
    </div>
  );
}
