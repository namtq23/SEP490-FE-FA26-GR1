import type { ColumnDef } from '@tanstack/react-table';
import { CircleOff, Eye, Pencil, Power, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { RowMenu } from '@/components/common/RowMenu';
import { formatDate, formatSignedPercent } from '@/lib/format';
import type { Season } from '../../services/catalog.types';
import { SEASON_TYPE_LABELS } from '../../utils/season-utils';
import { SeasonStatusBadge } from './SeasonStatusBadge';

export interface SeasonColumnOptions {
  today: string;
  usage: Record<string, number>;
  canEdit: boolean;
  canViewSheets: boolean;
  onEdit: (s: Season) => void;
  onToggle: (s: Season) => void;
  onDelete: (s: Season) => void;
  onViewSheets: (s: Season) => void;
}

/** Cột bảng Mùa (S24): tên · loại · từ–đến · ưu tiên · phụ thu mặc định · bảng giá dùng · trạng thái · ⋯. */
export function seasonColumns(o: SeasonColumnOptions): ColumnDef<Season, unknown>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Tên mùa',
      cell: ({ row }) => (
        <div className="flex min-w-44 items-baseline gap-2 whitespace-nowrap">
          <span className="font-semibold text-ink">{row.original.name}</span>
          <span className="font-mono text-mono text-ink-3">{row.original.code}</span>
        </div>
      ),
    },
    { id: 'type', header: 'Loại', cell: ({ row }) => SEASON_TYPE_LABELS[row.original.type] },
    {
      accessorKey: 'startDate',
      header: 'Từ – đến',
      cell: ({ row }) => (
        <span className="num whitespace-nowrap">
          {formatDate(row.original.startDate)} – {formatDate(row.original.endDate)}
        </span>
      ),
    },
    {
      accessorKey: 'priority',
      header: 'Ưu tiên',
      meta: { align: 'center' },
      cell: ({ row }) => <span className="num">{row.original.priority}</span>,
    },
    {
      accessorKey: 'defaultSurchargePct',
      header: 'Phụ thu mặc định',
      meta: { align: 'right' },
      cell: ({ row }) => <span className="num">{formatSignedPercent(row.original.defaultSurchargePct)}</span>,
    },
    {
      id: 'sheets',
      header: 'Bảng giá dùng',
      meta: { align: 'right' },
      accessorFn: (s) => o.usage[s.id] ?? 0,
      cell: ({ row }) => {
        const n = o.usage[row.original.id] ?? 0;
        return o.canViewSheets && n > 0 ? (
          <Link to={`/price-sheets?season=${row.original.id}`} className="num text-primary hover:underline">
            {n}
          </Link>
        ) : (
          <span className="num text-ink-3">{n}</span>
        );
      },
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => <SeasonStatusBadge season={row.original} today={o.today} />,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Thao tác</span>,
      meta: { align: 'right', className: 'w-10' },
      cell: ({ row }) => {
        const s = row.original;
        const n = o.usage[s.id] ?? 0;
        return (
          <RowMenu
            label={`Thao tác cho mùa ${s.name}`}
            items={[
              { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: () => o.onEdit(s), hidden: !o.canEdit },
              {
                key: 'toggle',
                label: s.disabled ? 'Bật lại mùa' : 'Tắt mùa',
                icon: s.disabled ? Power : CircleOff,
                onSelect: () => o.onToggle(s),
                hidden: !o.canEdit,
              },
              {
                key: 'sheets',
                label: `Xem ${n} bảng giá`,
                icon: Eye,
                onSelect: () => o.onViewSheets(s),
                hidden: !o.canViewSheets || n === 0,
              },
              {
                key: 'delete',
                label: 'Xoá',
                icon: Trash2,
                destructive: true,
                separatorBefore: true,
                hidden: !o.canEdit,
                onSelect: () => o.onDelete(s),
                disabledReason: n > 0 ? `Đang dùng bởi ${n} bảng giá — tắt mùa thay vì xoá` : undefined,
              },
            ]}
          />
        );
      },
    },
  ];
}
