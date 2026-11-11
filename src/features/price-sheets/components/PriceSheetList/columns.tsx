import type { ColumnDef } from '@tanstack/react-table';
import { ChevronRight } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDateTime } from '@/lib/format';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { PriceSheetRow } from '../../services/price-sheet-view.types';
import { ProgressMeter } from './ProgressMeter';

/** Cột danh sách bảng giá (S10): NCC · HĐ · Mùa · Loại · Tiến độ · Trạng thái · Cập nhật. */
export const priceSheetColumns: ColumnDef<PriceSheetRow, unknown>[] = [
  {
    id: 'supplier',
    header: 'Nhà cung cấp',
    accessorFn: (r) => r.supplierName,
    cell: ({ row }) => (
      <span className={row.original.sheet.status === 'expired' ? 'text-ink-3' : 'font-medium text-ink'}>
        {row.original.supplierName}
      </span>
    ),
  },
  {
    id: 'contract',
    header: 'HĐ',
    accessorFn: (r) => `${r.contractCode} ${r.addendumLabel ?? ''} v${r.sheet.version}`,
    cell: ({ row }) =>
      row.original.origin === 'direct' ? (
        <span className="text-ink-3">Nhập trực tiếp</span>
      ) : (
      <span className="grid gap-0.5">
        <span className="font-mono text-mono text-ink-2">
          {row.original.contractCode}
          {/* Phiên bản là của **hợp đồng/bảng giá**, không phải của mùa — mùa chỉ có một. */}
          {row.original.sheet.version > 1 && (
            <span className="ml-1 text-caption text-ink-3">· v{row.original.sheet.version}</span>
          )}
        </span>
        {/* HĐ nguyên tắc: giá thuộc đợt offer nào (phụ lục) mới là thông tin cần thấy. */}
        {row.original.addendumLabel && (
          <span className="text-caption text-ink-3">{row.original.addendumLabel}</span>
        )}
      </span>
      ),
  },
  {
    id: 'season',
    header: 'Mùa',
    accessorFn: (r) => r.seasonName,
    cell: ({ row }) => (
      <span className="text-ink-2">{row.original.seasonName}</span>
    ),
  },
  {
    id: 'type',
    header: 'Loại',
    accessorFn: (r) => SERVICE_TYPE_LABELS[r.sheet.serviceType],
    cell: ({ getValue }) => <span className="text-ink-2">{getValue<string>()}</span>,
  },
  {
    id: 'progress',
    header: 'Tiến độ',
    accessorFn: (r) => (r.progress.total ? r.progress.filled / r.progress.total : 0),
    cell: ({ row }) =>
      row.original.origin === 'direct' ? (
        <span className="text-ink-2 tabular-nums">{row.original.priceCount} giá</span>
      ) : (
        <ProgressMeter
          filled={row.original.progress.filled}
          total={row.original.progress.total}
          muted={row.original.sheet.status === 'returned' || row.original.sheet.status === 'expired'}
        />
      ),
  },
  {
    id: 'status',
    header: 'Trạng thái',
    accessorFn: (r) => r.sheet.status,
    cell: ({ row }) => <StatusBadge entity="priceSheet" status={row.original.sheet.status} />,
  },
  {
    id: 'updated',
    header: 'Cập nhật',
    accessorFn: (r) => r.sheet.updatedAt,
    cell: ({ row }) => (
      <span className="text-ink-2 tabular-nums">{formatDateTime(row.original.sheet.updatedAt)}</span>
    ),
  },
  {
    id: 'go',
    header: () => <span className="sr-only">Mở</span>,
    enableSorting: false,
    cell: () => <ChevronRight aria-hidden className="ml-auto size-4 text-ink-3" />,
    meta: { align: 'right', className: 'w-10' },
  },
];
