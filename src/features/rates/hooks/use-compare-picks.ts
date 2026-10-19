import { useCallback, useState } from 'react';
import type { Id } from '@/types/common';
import type { RateEntry } from '../services/rate.types';
import { compareItemOf, MAX_BOARD, toggleBoardItem, type CompareItem } from '../utils/compare-board';
import type { SupplierGroup } from '../utils/rate-grouping';

/** Mục đã chọn để so sánh ở trang Kho giá (≤4) + phân khúc của lần chọn đầu (mặc định của bảng so sánh). */
export function useComparePicks() {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [firstSegment, setFirstSegment] = useState<Id | undefined>();
  const [boardOpen, setBoardOpen] = useState(false);

  const update = useCallback(
    (next: CompareItem[], segmentOfFirst?: Id) => {
      if (items.length === 0 && next.length > 0) setFirstSegment(segmentOfFirst);
      if (next.length < 2) setBoardOpen(false);
      setItems(next);
    },
    [items.length],
  );

  const toggleEntry = useCallback(
    (entry: RateEntry) => update(toggleBoardItem(items, compareItemOf(entry)), entry.segmentId),
    [items, update],
  );

  /** Chọn cả NCC: bỏ mọi mục của NCC nếu đã chọn, không thì chọn mục rẻ nhất ở phân khúc tham chiếu. */
  const toggleSupplier = useCallback(
    (group: SupplierGroup, refSegment?: Id) => {
      if (items.some((i) => i.supplierId === group.supplierId))
        return update(items.filter((i) => i.supplierId !== group.supplierId));
      const entry = (refSegment && group.lowest[refSegment]?.entry) || group.items[0]?.primary;
      if (entry && items.length < MAX_BOARD) update([...items, compareItemOf(entry)], entry.segmentId);
    },
    [items, update],
  );

  const remove = useCallback(
    (serviceItemId: Id) => update(items.filter((i) => i.serviceItemId !== serviceItemId)),
    [items, update],
  );

  const clear = useCallback(() => update([]), [update]);

  return { items, firstSegment, toggleEntry, toggleSupplier, remove, clear, boardOpen, setBoardOpen };
}
