import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type Row,
  type SortingState,
} from '@tanstack/react-table';
import { ChevronDown } from 'lucide-react';
import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ALIGN_CLASS } from '@/components/common/DataTable/column-meta';
import { SortableHeader } from '@/components/common/DataTable/SortableHeader';
import { SERVICE_TYPE_ORDER } from '@/lib/labels';
import type { ServiceType } from '@/types/common';
import type { SupplierSummary } from '../../services/supplier-view.types';
import { SUPPLIER_GROUP_LABELS } from '../../utils/supplier-list-view';
import { supplierGroupColumns } from './supplier-columns';

/** Mỗi nhóm hiện sẵn 10 NCC, còn lại bấm "Xem thêm". */
const PREVIEW = 10;

interface GroupedSupplierTableProps {
  rows: SupplierSummary[];
  onRowClick: (row: SupplierSummary) => void;
  toolbar: ReactNode;
}

/**
 * Danh sách NCC gộp theo loại dịch vụ trong MỘT bảng: một hàng tiêu đề cột chung, mỗi nhóm mở đầu bằng một
 * dòng nhóm ("Nhà cung cấp Lưu trú · 29"), hiện 10 dòng đầu + "Xem thêm". Bấm tiêu đề cột sắp xếp trong từng nhóm.
 */
export function GroupedSupplierTable({ rows, onRowClick, toolbar }: GroupedSupplierTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expanded, setExpanded] = useState<Partial<Record<ServiceType, boolean>>>({});
  const table = useReactTable({
    data: rows,
    columns: supplierGroupColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (r) => r.supplier.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const sorted = table.getRowModel().rows;
  const groups = SERVICE_TYPE_ORDER.map((type) => ({
    type,
    rows: sorted.filter((r) => r.original.supplier.type === type),
  })).filter((g) => g.rows.length > 0);
  const colSpan = supplierGroupColumns.length;

  const open = (row: Row<SupplierSummary>, e: MouseEvent | KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    onRowClick(row.original);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-sheet shadow-card">
      <div className="border-b border-rule px-3 py-2.5">{toolbar}</div>
      <div className="overflow-x-auto">
        <table className="data-table w-full border-collapse" data-density="comfort">
          <caption className="sr-only">Nhà cung cấp theo loại dịch vụ</caption>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta;
                  const dir = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined}
                      className={`px-3 ${ALIGN_CLASS[meta?.align ?? 'left']} ${meta?.className ?? ''}`}
                    >
                      <SortableHeader header={header} />
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          {groups.map((g) => {
            const showAll = expanded[g.type] || g.rows.length <= PREVIEW;
            const visible = showAll ? g.rows : g.rows.slice(0, PREVIEW);
            const label = `Nhà cung cấp ${SUPPLIER_GROUP_LABELS[g.type]}`;
            return (
              <tbody key={g.type} aria-label={label}>
                <tr className="bg-sheet-2 hover:bg-sheet-2">
                  <th
                    scope="rowgroup"
                    colSpan={colSpan}
                    className="px-3 py-2 text-left font-semibold text-ink"
                  >
                    {label}
                    <span className="ml-2 text-caption font-normal text-ink-3">{g.rows.length}</span>
                  </th>
                </tr>
                {visible.map((row) => (
                  <tr
                    key={row.id}
                    tabIndex={0}
                    className="cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    onClick={(e) => open(row, e)}
                    onKeyDown={(e) => e.key === 'Enter' && open(row, e)}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta;
                      return (
                        <td
                          key={cell.id}
                          className={`px-3 ${ALIGN_CLASS[meta?.align ?? 'left']} ${meta?.className ?? ''}`}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {g.rows.length > PREVIEW && (
                  <tr className="hover:bg-transparent">
                    <td colSpan={colSpan} className="px-3 py-1.5">
                      <button
                        type="button"
                        onClick={() => setExpanded((s) => ({ ...s, [g.type]: !showAll }))}
                        aria-expanded={showAll}
                        className="inline-flex items-center gap-1 text-caption font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {showAll ? 'Thu gọn' : `Xem thêm ${g.rows.length - PREVIEW}`}
                        <ChevronDown aria-hidden className={`size-3.5 ${showAll ? 'rotate-180' : ''}`} />
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
