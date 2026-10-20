import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Trash2 } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import type { Country } from '../../services/country.types';

interface Options {
  canEdit: boolean;
  onRename: (c: Country) => void;
  onDelete: (c: Country) => void;
}

/** Cột Quản trị › Khu vực: Mã · Tên · Tên tiếng Anh · Số NCC · thao tác. */
export function countryColumns(o: Options): ColumnDef<Country, unknown>[] {
  return [
    {
      id: 'code',
      header: 'Mã',
      accessorFn: (c) => c.code,
      cell: ({ getValue }) => <span className="font-mono text-mono">{getValue<string>()}</span>,
    },
    { id: 'name', header: 'Tên khu vực', accessorFn: (c) => c.name },
    {
      id: 'nameEn',
      header: 'Tên tiếng Anh',
      accessorFn: (c) => c.nameEn ?? '',
      cell: ({ getValue }) => <span className="text-ink-2">{getValue<string>() || '—'}</span>,
    },
    {
      id: 'suppliers',
      header: 'Nhà cung cấp',
      meta: { align: 'right' },
      accessorFn: (c) => c.supplierCount,
      cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()}</span>,
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      cell: ({ row: { original: c } }) =>
        o.canEdit && (
          <RowMenu
            label={`Thao tác cho ${c.name}`}
            items={[
              { key: 'rename', label: 'Đổi tên', icon: Pencil, onSelect: () => o.onRename(c) },
              {
                key: 'delete',
                label: 'Xoá',
                icon: Trash2,
                destructive: true,
                onSelect: () => o.onDelete(c),
                disabledReason: c.supplierCount > 0 ? `Đang có ${c.supplierCount} nhà cung cấp` : undefined,
              },
            ]}
          />
        ),
    },
  ];
}
