import type { ColumnDef } from '@tanstack/react-table';
import { Link } from 'react-router';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/lib/format';
import type { Group } from './types';

/** Cột danh sách đoàn — cùng cách trình bày với danh sách báo giá (ô chính 2 dòng, ngày, số khách, trạng thái). */
export function groupColumns({ showStatus }: { showStatus: boolean }): ColumnDef<Group, unknown>[] {
  const columns: ColumnDef<Group, unknown>[] = [
    {
      id: 'name',
      header: 'Đoàn',
      accessorFn: (g) => g.name,
      cell: ({ row }) => {
        const g = row.original;
        return (
          <span className="flex min-w-0 flex-col break-words">
            <span className="font-medium text-ink">{g.name}</span>
            <span className="text-caption text-ink-3">
              {g.partnerName}
              {g.tourName && ` · ${g.tourName}`}
            </span>
          </span>
        );
      },
    },
    {
      id: 'quotation',
      header: 'Báo giá',
      accessorFn: (g) => g.quotationNumber ?? '',
      cell: ({ row }) => {
        const g = row.original;
        if (!g.quotationId) return <span className="text-ink-3">—</span>;
        return (
          <Link
            to={`/quotes/${g.quotationId}`}
            onClick={(e) => e.stopPropagation()}
            className="num whitespace-nowrap text-primary-ink underline-offset-2 hover:underline"
          >
            {g.quotationNumber} · v{g.versionNumber}
          </Link>
        );
      },
    },
    {
      id: 'startDate',
      header: 'Khởi hành',
      accessorFn: (g) => g.startDate,
      cell: ({ row }) => (
        <span className="num whitespace-nowrap">
          {formatDate(row.original.startDate)} – {formatDate(row.original.endDate)}
        </span>
      ),
    },
    {
      id: 'guests',
      header: 'Khách',
      accessorFn: (g) => g.guestCount ?? 0,
      meta: { className: 'text-right' },
      cell: ({ row }) => <span className="num">{row.original.guestCount ?? 0}</span>,
    },
  ];
  if (showStatus)
    columns.push({
      id: 'status',
      header: 'Trạng thái',
      accessorFn: (g) => g.status,
      cell: ({ row }) => <StatusBadge entity="groupStatus" status={row.original.status} />,
    });
  return columns;
}
