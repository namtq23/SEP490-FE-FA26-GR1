import type { ColumnDef } from '@tanstack/react-table';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { Id, ServiceType } from '@/types/common';
import type { ServiceItem } from '../../services/service-item.types';
import { ServiceRowMenu, type ServiceRowActions } from './ServiceRowMenu';
import { typeColumns } from './service-type-columns';

type Col = ColumnDef<ServiceItem, unknown>;
const right = { align: 'right' as const };

export function serviceColumns(
  type: ServiceType,
  label: string,
  itemSeasons: Record<Id, string[]>,
  actions: ServiceRowActions | null,
): Col[] {
  return [
    {
      id: 'name',
      header: label,
      accessorFn: (i) => i.sortOrder,
      cell: ({ row }) => {
        const i = row.original;
        return (
          <span className={i.active ? 'flex flex-col' : 'flex flex-col text-ink-3 opacity-60'}>
            <span className="inline-flex items-center gap-2 font-medium">
              <span className={i.active ? undefined : 'line-through'}>{i.name}</span>
              {i.type === 'hotel' && i.isRoh && (
                <span className="rounded-sm bg-primary-wash px-1 text-caption text-primary-ink">ROH</span>
              )}
              {!i.active && <StatusBadge entity="serviceItem" status="inactive" />}
            </span>
            <span className="font-mono text-mono text-ink-3">{i.code}</span>
          </span>
        );
      },
    },
    ...typeColumns(type),
    {
      id: 'i18n',
      header: 'Tên dịch',
      enableSorting: false,
      cell: ({ row }) => (
        <span className="inline-flex gap-1.5 text-caption">
          <span className={row.original.nameEn ? 'text-ink-2' : 'text-ink-3 line-through'}>EN</span>
          <span lang="zh" className={row.original.nameZh ? 'text-ink-2' : 'text-ink-3 line-through'}>
            中文
          </span>
          <span className="sr-only">
            {row.original.nameEn ? 'có tên tiếng Anh' : 'chưa có tên tiếng Anh'},{' '}
            {row.original.nameZh ? 'có tên tiếng Trung' : 'chưa có tên tiếng Trung'}
          </span>
        </span>
      ),
    },
    {
      id: 'seasons',
      header: 'Trong bảng giá',
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-ink-2">{itemSeasons[row.original.id]?.join(', ') || '—'}</span>
      ),
    },
    ...(actions
      ? [
          {
            id: 'menu',
            header: () => <span className="sr-only">Thao tác</span>,
            enableSorting: false,
            meta: right,
            cell: ({ row }) => <ServiceRowMenu item={row.original} actions={actions} />,
          } as Col,
        ]
      : []),
  ];
}
