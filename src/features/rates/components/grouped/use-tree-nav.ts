import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Id } from '@/types/common';
import type { GroupedItem, SupplierGroup } from '../../utils/rate-grouping';

export type TreeRow =
  | { key: string; kind: 'supplier'; group: SupplierGroup }
  | { key: string; kind: 'item'; group: SupplierGroup; item: GroupedItem };

interface TreeNavHandlers {
  onSelect: (row: TreeRow) => void;
  onOpen: (row: TreeRow) => void;
}

/**
 * Điều hướng cây NCC → mục bằng bàn phím (roving tabindex):
 * ↑↓ đổi dòng · → mở NCC / vào mục đầu · ← thu NCC / về dòng NCC · Space chọn so sánh · Enter xem nhanh.
 */
export function useTreeNav(groups: SupplierGroup[], handlers: TreeNavHandlers) {
  const [expanded, setExpanded] = useState<Set<Id>>(() => new Set());
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTableSectionElement>(null);

  const rows = useMemo<TreeRow[]>(
    () =>
      groups.flatMap((group) => [
        { key: `s:${group.supplierId}`, kind: 'supplier' as const, group },
        ...(expanded.has(group.supplierId)
          ? group.items.map((item) => ({
              key: `i:${item.serviceItemId}`,
              kind: 'item' as const,
              group,
              item,
            }))
          : []),
      ]),
    [groups, expanded],
  );
  const current = rows.find((r) => r.key === activeKey) ? activeKey : (rows[0]?.key ?? null);

  const focusKey = useCallback((key: string) => {
    setActiveKey(key);
    // Dòng mới có thể vừa được vẽ (mở rộng) → focus ở khung hình kế tiếp.
    requestAnimationFrame(() =>
      bodyRef.current?.querySelector<HTMLElement>(`[data-tree-row="${CSS.escape(key)}"]`)?.focus(),
    );
  }, []);

  const setOpen = useCallback((supplierId: Id, open: boolean) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open) next.add(supplierId);
      else next.delete(supplierId);
      return next;
    });
  }, []);

  const onKeyDown = useCallback(
    (row: TreeRow) => (e: KeyboardEvent<HTMLTableRowElement>) => {
      if (e.target !== e.currentTarget) return;
      const i = rows.findIndex((r) => r.key === row.key);
      const isOpen = expanded.has(row.group.supplierId);
      const go = (key?: string) => {
        e.preventDefault();
        if (key) focusKey(key);
      };
      switch (e.key) {
        case 'ArrowDown':
          return go(rows[i + 1]?.key);
        case 'ArrowUp':
          return go(rows[i - 1]?.key);
        case 'Home':
          return go(rows[0]?.key);
        case 'End':
          return go(rows[rows.length - 1]?.key);
        case 'ArrowRight':
          e.preventDefault();
          if (row.kind === 'supplier' && !isOpen) setOpen(row.group.supplierId, true);
          else if (row.kind === 'supplier') focusKey(`i:${row.group.items[0]?.serviceItemId}`);
          return;
        case 'ArrowLeft':
          e.preventDefault();
          if (row.kind === 'item') focusKey(`s:${row.group.supplierId}`);
          else if (isOpen) setOpen(row.group.supplierId, false);
          return;
        case ' ':
          e.preventDefault();
          return handlers.onSelect(row);
        case 'Enter':
          e.preventDefault();
          return handlers.onOpen(row);
      }
    },
    [rows, expanded, focusKey, setOpen, handlers],
  );

  return {
    rows,
    bodyRef,
    activeKey: current,
    setActiveKey,
    isExpanded: (supplierId: Id) => expanded.has(supplierId),
    toggle: (supplierId: Id) => setOpen(supplierId, !expanded.has(supplierId)),
    onKeyDown,
  };
}
