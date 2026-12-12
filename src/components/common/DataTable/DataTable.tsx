import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  flexRender,
  type ColumnDef,
  type Row,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import { useEffect, useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ALIGN_CLASS } from './column-meta';
import { DataTableFrame } from './DataTableFrame';
import { DataTablePagination } from './DataTablePagination';
import { selectionColumn } from './selection-column';
import { SortableHeader } from './SortableHeader';

interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[];
  data: T[] | undefined;
  isLoading?: boolean;
  getRowId?: (row: T) => string;
  /** Bấm dòng → mở chi tiết. */
  onRowClick?: (row: T) => void;
  /** Hiện cột chọn dòng (khi có quyền thao tác hàng loạt). */
  enableSelection?: boolean;
  canSelectRow?: (row: T) => boolean;
  onSelectionChange?: (rows: T[]) => void;
  /**
   * Chọn dòng điều khiển từ ngoài (id dòng → true). Dùng khi trang tự giữ danh sách đã chọn (Kho giá):
   * dòng đã chọn được tô nền dù không bật cột chọn của bảng.
   */
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
  initialSorting?: SortingState;
  pageSize?: 25 | 50 | 100;
  /** dense = 28px (lưới số liệu) · default = 32px · comfort = 44px (danh sách có ô 2 dòng). */
  density?: 'default' | 'dense' | 'comfort';
  /** Thanh công cụ (tìm, lọc, sắp xếp) — hiện tách riêng phía trên bảng. */
  toolbar?: ReactNode;
  /** Trang hiện tại (dùng khi phân trang phía server). Khi không truyền → trang tự quản lý nội bộ. */
  pageIndex?: number;
  /** Tổng số dòng (dùng khi phân trang phía server). Khi không truyền → đếm từ data truyền vào. */
  totalCount?: number;
  /** Callback khi đổi trang (bắt buộc nếu truyền pageIndex). Cùng tác dụng với `serverPagination`. */
  onPageChange?: (pageIndex: number) => void;
  /** Hiện khi không có dòng nào (EmptyState). */
  empty?: ReactNode;
  /** Mô tả bảng cho trình đọc màn hình. */
  caption?: string;
  className?: string;
  /**
   * Phân trang phía server: `data` chỉ là trang hiện tại, `total` là tổng số dòng của API.
   * Bỏ trống = bảng tự cắt trang trên toàn bộ `data`.
   */
  serverPagination?: ServerPagination;
}

export interface ServerPagination {
  /** Trang hiện tại, bắt đầu từ 1 (giống `page` của API). */
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number, pageSize: number) => void;
}

/**
 * Mảng rỗng cố định khi `data` chưa có (đang tải / lỗi API). `data ?? []` tạo mảng mới mỗi lần render
 * → TanStack coi là dữ liệu đổi, tự reset trang (setState) → render lại → lặp vô hạn, treo trang.
 */
const NO_ROWS: never[] = [];

const INTERACTIVE =
  'button, a, input, select, textarea, label, [role="checkbox"], [role="menuitem"], [role="switch"]';

/** Bảng dữ liệu chung (TanStack Table): sắp xếp, phân trang 25/50/100, bấm dòng, chọn dòng. */
export function DataTable<T>({
  columns,
  data,
  isLoading,
  getRowId,
  onRowClick,
  enableSelection,
  canSelectRow,
  onSelectionChange,
  rowSelection: controlledSelection,
  onRowSelectionChange,
  initialSorting = [],
  pageSize = 25,
  density = 'default',
  pageIndex: controlledPageIndex,
  totalCount,
  onPageChange,
  empty,
  caption,
  className,
  serverPagination,
  toolbar,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [innerSelection, setInnerSelection] = useState<RowSelectionState>({});
  const rowSelection = controlledSelection ?? innerSelection;
  const allColumns = useMemo(
    () => (enableSelection ? [selectionColumn<T>(), ...columns] : columns),
    [columns, enableSelection],
  );

  // pageIndex/totalCount/onPageChange (đánh số từ 0) là cách khai báo cũ của phân trang phía server.
  const server: ServerPagination | undefined =
    serverPagination ??
    (controlledPageIndex !== undefined && totalCount !== undefined && onPageChange
      ? {
          page: controlledPageIndex + 1,
          pageSize,
          total: totalCount,
          onChange: (page) => onPageChange(page - 1),
        }
      : undefined);

  const table = useReactTable({
    data: data ?? NO_ROWS,
    columns: allColumns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: (updater) => {
      const next = typeof updater === 'function' ? updater(rowSelection) : updater;
      if (!controlledSelection) setInnerSelection(next);
      onRowSelectionChange?.(next);
    },
    enableRowSelection: canSelectRow ? (row: Row<T>) => canSelectRow(row.original) : !!enableSelection,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize } },
    ...(server && {
      manualPagination: true,
      rowCount: server.total,
      state: {
        sorting,
        rowSelection,
        pagination: { pageIndex: server.page - 1, pageSize: server.pageSize },
      },
      onPaginationChange: (updater) => {
        const current = { pageIndex: server.page - 1, pageSize: server.pageSize };
        const next = typeof updater === 'function' ? updater(current) : updater;
        // Đổi số dòng/trang → về trang 1.
        const page = next.pageSize !== current.pageSize ? 1 : next.pageIndex + 1;
        server.onChange(page, next.pageSize);
      },
    }),
  });

  useEffect(() => {
    onSelectionChange?.(table.getSelectedRowModel().rows.map((r) => r.original));
  }, [rowSelection, onSelectionChange, table]);

  const open = (row: Row<T>, e: MouseEvent | KeyboardEvent) => {
    if (!onRowClick || (e.target as HTMLElement).closest(INTERACTIVE)) return;
    onRowClick(row.original);
  };

  const rows = table.getRowModel().rows;
  const showEmpty = !isLoading && rows.length === 0;

  return (
    <DataTableFrame toolbar={toolbar} className={className}>
      <div className="overflow-x-auto">
        <table className="data-table w-full border-collapse" data-density={density}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta;
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                      }
                      // Tên cột mặc định sát lề trái (kể cả cột số căn phải); cột nào cần thì đặt meta.headerAlign.
                      className={cn('px-3', ALIGN_CLASS[meta?.headerAlign ?? 'left'], meta?.className)}
                    >
                      <SortableHeader header={header} />
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 5 }, (_, i) => (
                <tr key={`sk-${i}`}>
                  {allColumns.map((_c, j) => (
                    <td key={j} className="px-3">
                      <Skeleton className="h-3.5 w-full max-w-40" />
                    </td>
                  ))}
                </tr>
              ))}
            {rows.map((row) => (
              <tr
                key={row.id}
                data-state={row.getIsSelected() ? 'selected' : undefined}
                className={cn(
                  onRowClick &&
                    'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                )}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={(e) => open(row, e)}
                onKeyDown={(e) => e.key === 'Enter' && open(row, e)}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta;
                  return (
                    <td
                      key={cell.id}
                      className={cn('px-3', ALIGN_CLASS[meta?.align ?? 'left'], meta?.className)}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showEmpty ? (
        <div className="p-4">
          {empty ?? <p className="py-8 text-center text-caption text-ink-3">Không có dữ liệu</p>}
        </div>
      ) : (
        !isLoading && <DataTablePagination table={table} />
      )}
    </DataTableFrame>
  );
}
