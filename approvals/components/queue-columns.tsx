import type { ColumnDef } from '@tanstack/react-table';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { DEPARTMENT_LABELS, SERVICE_TYPE_LABELS, departmentOfServiceType } from '@/lib/labels';
import type { ApprovalQueueRow } from '../services/approval.service';
import { formatWaiting } from '../utils/review';

const NOWRAP = { className: 'whitespace-nowrap' };

/** Cột hàng đợi duyệt (S14), sắp theo thời gian chờ (lâu nhất trên). */
export function queueColumns(nowMs: number): ColumnDef<ApprovalQueueRow, unknown>[] {
  return [
    {
      id: 'sheet',
      header: 'Bảng giá',
      accessorFn: (r) => r.supplierName,
      cell: ({ row }) => (
        <span className="flex flex-col py-1">
          <span className="font-medium text-ink">{row.original.supplierName}</span>
          <span className="text-caption text-ink-3">
            {row.original.seasonName}
            {row.original.sheet.version > 1 && ` · v${row.original.sheet.version}`}
          </span>
        </span>
      ),
    },
    {
      id: 'contract',
      header: 'HĐ',
      accessorFn: (r) => r.contractCode,
      cell: ({ getValue }) => <span className="font-mono text-mono text-ink-2">{getValue<string>()}</span>,
      meta: NOWRAP,
    },
    {
      id: 'department',
      header: 'Bộ phận',
      accessorFn: (r) => DEPARTMENT_LABELS[departmentOfServiceType(r.sheet.serviceType)],
    },
    { id: 'type', header: 'Loại', accessorFn: (r) => SERVICE_TYPE_LABELS[r.sheet.serviceType], meta: NOWRAP },
    { id: 'submitter', header: 'Người gửi', accessorFn: (r) => r.submitterName },
    {
      id: 'submittedAt',
      meta: NOWRAP,
      header: 'Gửi lúc',
      accessorFn: (r) => r.sheet.submittedAt ?? '',
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.sheet.submittedAt ? formatDateTime(row.original.sheet.submittedAt) : '—'}
        </span>
      ),
    },
    {
      id: 'waiting',
      meta: NOWRAP,
      header: 'Chờ',
      accessorFn: (r) => r.sheet.submittedAt ?? '',
      sortDescFirst: false,
      cell: ({ row, table }) => (
        <span
          className={table.getRowModel().rows[0]?.id === row.id ? 'font-semibold text-ink' : 'text-ink-2'}
        >
          {formatWaiting(row.original.sheet.submittedAt, nowMs)}
        </span>
      ),
    },
    {
      id: 'flags',
      meta: NOWRAP,
      header: 'Cờ',
      accessorFn: (r) => r.conflictCount,
      cell: ({ row }) =>
        row.original.conflictCount > 0 ? (
          <span className="line-flag">
            <TriangleAlert aria-hidden className="size-3" />
            {row.original.conflictCount} ô lệch
          </span>
        ) : (
          <span className="text-ink-3">—</span>
        ),
    },
    {
      id: 'status',
      meta: NOWRAP,
      header: 'Trạng thái',
      enableSorting: false,
      cell: ({ row }) => <StatusBadge entity="priceSheet" status={row.original.sheet.status} />,
    },
    {
      id: 'open',
      header: () => <span className="sr-only">Thao tác</span>,
      enableSorting: false,
      meta: { align: 'right' },
      cell: ({ row }) => (
        <Button variant="outline" size="sm" asChild>
          <Link to={`/approvals/${row.original.sheet.id}`}>Mở duyệt</Link>
        </Button>
      ),
    },
  ];
}
