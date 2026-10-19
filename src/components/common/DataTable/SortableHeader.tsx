import type { Header } from '@tanstack/react-table';
import { flexRender } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Tiêu đề cột: bấm để sắp xếp (tăng → giảm → bỏ). */
export function SortableHeader<T>({ header }: { header: Header<T, unknown> }) {
  if (header.isPlaceholder) return null;
  const content = flexRender(header.column.columnDef.header, header.getContext());
  if (!header.column.getCanSort()) return <>{content}</>;
  const sorted = header.column.getIsSorted();
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown;
  const right = header.column.columnDef.meta?.align === 'right';
  return (
    <button
      type="button"
      onClick={header.column.getToggleSortingHandler()}
      className={cn(
        'inline-flex items-center gap-1 uppercase hover:text-ink focus-visible:outline-2 focus-visible:outline-ring',
        right && 'flex-row-reverse',
      )}
    >
      {content}
      <Icon aria-hidden className={cn('size-3', !sorted && 'opacity-50')} />
    </button>
  );
}
