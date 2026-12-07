import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RowMenu } from '@/components/common/RowMenu';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { VisaTypeSheet } from '../components/visa-types/VisaTypeSheet';
import { SettingsTabs } from '../components/SettingsTabs';
import { useDeleteVisaType, useVisaTypes } from '../hooks/use-visa-types';
import type { VisaTypeItem } from '../services/visa-types.api';

/** Cấu hình › Loại visa: danh mục dùng khi tạo dịch vụ visa của NCC. Loại đang dùng không xoá được. */
export function VisaTypesPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const types = useVisaTypes();
  const remove = useDeleteVisaType();
  const [sheet, setSheet] = useState<{ open: boolean; type?: VisaTypeItem }>({ open: false });
  const [deleting, setDeleting] = useState<VisaTypeItem | null>(null);

  const columns = useMemo<ColumnDef<VisaTypeItem, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Mã',
        cell: ({ row }) => <span className="font-mono text-mono text-ink-2">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Tên loại',
        cell: ({ row }) => <span className="font-semibold text-ink">{row.original.name}</span>,
      },
      {
        accessorKey: 'description',
        header: 'Mô tả',
        cell: ({ row }) => <span className="text-ink-2">{row.original.description ?? '—'}</span>,
      },
      {
        id: 'usage',
        header: 'Dịch vụ đang dùng',
        meta: { align: 'right' },
        accessorFn: (t) => t.usageCount,
        cell: ({ row }) => <span className="num">{row.original.usageCount}</span>,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        meta: { align: 'right', className: 'w-10' },
        cell: ({ row }) => {
          const t = row.original;
          return (
            <RowMenu
              label={`Thao tác cho loại ${t.name}`}
              items={[
                {
                  key: 'edit',
                  label: 'Sửa',
                  icon: Pencil,
                  onSelect: () => setSheet({ open: true, type: t }),
                },
                {
                  key: 'delete',
                  label: 'Xoá',
                  icon: Trash2,
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => setDeleting(t),
                  disabledReason: t.usageCount > 0 ? `Đang dùng bởi ${t.usageCount} dịch vụ visa` : undefined,
                },
              ].map((i) => ({ ...i, hidden: !canEdit }))}
            />
          );
        },
      },
    ],
    [canEdit],
  );

  const addButton = canEdit && (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm loại visa
    </Button>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Loại visa dùng cho dịch vụ visa của NCC${canEdit ? '' : ' · chỉ xem'}`}
        actions={addButton}
      />
      <SettingsTabs />
      {types.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được loại visa"
          detail={types.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void types.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={types.data}
          isLoading={types.isLoading}
          getRowId={(t) => t.id}
          onRowClick={canEdit ? (type) => setSheet({ open: true, type }) : undefined}
          caption="Danh sách loại visa"
          empty={<EmptyState title="Chưa có loại visa nào." action={addButton || undefined} />}
        />
      )}
      {canEdit && (
        <VisaTypeSheet
          open={sheet.open}
          type={sheet.type}
          types={types.data ?? []}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá loại ${deleting?.name ?? ''}?`}
        description="Chưa có dịch vụ visa nào dùng loại này. Xoá xong không khôi phục được."
        confirmLabel="Xoá loại"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
