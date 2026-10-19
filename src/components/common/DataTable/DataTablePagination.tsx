import type { Table } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatNumber } from '@/lib/format';
import { PAGE_SIZE_OPTIONS } from './page-size';

/** Phân trang 25/50/100 — không cuộn vô hạn. Hỗ trợ phân trang phía server qua totalCount/pageIndex/onPageChange. */
export function DataTablePagination<T>({
  table,
  totalCount,
  pageIndex: controlledPageIndex,
  onPageChange,
}: {
  table: Table<T>;
  totalCount?: number;
  pageIndex?: number;
  onPageChange?: (pageIndex: number) => void;
}) {
  const { pageSize } = table.getState().pagination;
  const pageIndex = controlledPageIndex ?? table.getState().pagination.pageIndex;
  const total = totalCount ?? table.getFilteredRowModel().rows.length;
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pageSize);
  const selected = table.getFilteredSelectedRowModel().rows.length;
  const pageCount = totalCount ? Math.ceil(total / pageSize) : table.getPageCount();

  const goToPage = (next: number) => {
    if (onPageChange) {
      onPageChange(next);
    } else {
      table.setPageIndex(next);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-3 py-2 text-caption text-ink-3">
      <span aria-live="polite">
        {selected > 0 && (
          <span className="mr-3 font-semibold text-ink">Đã chọn {formatNumber(selected)}</span>
        )}
        Hiển thị {formatNumber(from)}–{formatNumber(to)} / {formatNumber(total)}
      </span>
      <div className="flex items-center gap-2">
        <span>Số dòng</span>
        <Select value={String(pageSize)} onValueChange={(v) => table.setPageSize(Number(v))}>
          <SelectTrigger size="sm" className="w-20" aria-label="Số dòng mỗi trang">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="tabular-nums">Trang {pageIndex + 1}/{Math.max(1, pageCount)}</span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Trang trước"
          onClick={() => goToPage(pageIndex - 1)}
          disabled={pageIndex <= 0}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Trang sau"
          onClick={() => goToPage(pageIndex + 1)}
          disabled={pageIndex >= pageCount - 1}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
