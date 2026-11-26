import type { Table } from '@tanstack/react-table';
import { PaginationBar } from './PaginationBar';

/** Phân trang 25/50/100 — không cuộn vô hạn. */
export function DataTablePagination<T>({ table }: { table: Table<T> }) {
  const { pageIndex, pageSize } = table.getState().pagination;
  // Phân trang phía server: tổng lấy từ `rowCount` (meta.total của API); còn lại đếm dòng đã lọc.
  const total = table.options.manualPagination
    ? table.getRowCount()
    : table.getFilteredRowModel().rows.length;
  return (
    <PaginationBar
      page={pageIndex + 1}
      pageCount={table.getPageCount()}
      pageSize={pageSize}
      total={total}
      selected={table.getFilteredSelectedRowModel().rows.length}
      onPageChange={(page) => table.setPageIndex(page - 1)}
      onPageSizeChange={(size) => table.setPageSize(size)}
    />
  );
}
