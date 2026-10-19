import type { ColumnDef } from '@tanstack/react-table';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { SupplierSummary } from '../../services/supplier-view.types';
import { SUPPLIERS_API } from '../../utils/api-mode';
import { contractBadgeSuffix } from '../../utils/contract-status';
import { SheetCounts } from './SheetCounts';
import { SupplierTypeLabel } from './SupplierTypeIcon';
import { formatDate } from '@/lib/format';

/**
 * Cột danh sách NCC (S06): Tên · Loại · Khu vực · Hạng/quy mô · HĐ hiện hành · Trạng thái HĐ · Bảng giá · Cập nhật.
 * API thật: bỏ cột Bảng giá — bảng giá/duyệt giá thuộc phần giá (BE-PRC), chưa có ở BE.
 */
const allColumns: ColumnDef<SupplierSummary, unknown>[] = [
  {
    id: 'name',
    header: 'Tên NCC',
    meta: { className: 'min-w-56' },
    accessorFn: (r) => r.supplier.name,
    sortingFn: (a, b) => a.original.supplier.name.localeCompare(b.original.supplier.name, 'vi'),
    cell: ({ row }) => (
      <span className="flex flex-col">
        <span className="font-semibold text-ink">{row.original.supplier.name}</span>
        <span className="font-mono text-mono text-ink-3">{row.original.supplier.code}</span>
      </span>
    ),
  },
  {
    id: 'type',
    header: 'Loại',
    accessorFn: (r) => SERVICE_TYPE_LABELS[r.supplier.type],
    cell: ({ row }) => <SupplierTypeLabel type={row.original.supplier.type} />,
  },
  {
    id: 'region',
    header: 'Khu vực',
    accessorFn: (r) => r.regionName,
    cell: ({ getValue }) => <span className="text-ink-2">{getValue<string>()}</span>,
  },
  {
    id: 'scale',
    header: 'Hạng / quy mô',
    accessorFn: (r) => r.scale,
    enableSorting: false,
    cell: ({ getValue }) => <span className="text-ink-2">{getValue<string>()}</span>,
  },
  {
    id: 'contract',
    header: 'HĐ hiện hành',
    accessorFn: (r) => r.currentContract?.code ?? '',
    cell: ({ row }) =>
      row.original.currentContract ? (
        <span className="font-mono text-mono text-ink-2">{row.original.currentContract.code}</span>
      ) : (
        <span className="text-ink-3">Chưa có HĐ</span>
      ),
  },
  {
    id: 'contractStatus',
    header: 'Trạng thái HĐ',
    accessorFn: (r) => r.currentContract?.daysLeft ?? -99999,
    cell: ({ row }) => {
      const c = row.original.currentContract;
      return c ? (
        <StatusBadge entity="contract" status={c.status} suffix={contractBadgeSuffix(c)} />
      ) : (
        <span className="text-ink-3">—</span>
      );
    },
  },
  {
    id: 'sheets',
    header: 'Bảng giá',
    enableSorting: false,
    cell: ({ row }) => <SheetCounts counts={row.original.sheetCounts} />,
  },
  {
    id: 'updated',
    header: 'Cập nhật',
    accessorFn: (r) => r.lastActivityAt,
    meta: { align: 'right' },
    cell: ({ row }) => (
      <span className="text-ink-2 tabular-nums">{formatDate(row.original.lastActivityAt)}</span>
    ),
  },
];

export const supplierColumns = SUPPLIERS_API ? allColumns.filter((c) => c.id !== 'sheets') : allColumns;
