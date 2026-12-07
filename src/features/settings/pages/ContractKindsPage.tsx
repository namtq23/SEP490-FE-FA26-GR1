import type { ColumnDef } from '@tanstack/react-table';
import { CircleOff, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { RowMenu } from '@/components/common/RowMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ContractKindSheet } from '../components/contract-kinds/ContractKindSheet';
import { SettingsTabs } from '../components/SettingsTabs';
import { useContractKinds, useDeleteContractKind, useSetContractKindDisabled } from '../hooks/use-catalog';
import type { ContractKindItem } from '../services/catalog.types';

/**
 * Cấu hình › Loại hợp đồng: danh mục thay cho enum cứng — Lưu trú tự thêm loại HĐ (nguyên tắc, năm…)
 * và loại phụ lục (offer, khuyến mại). Loại đang dùng chỉ khoá được, không xoá.
 */
export function ContractKindsPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const kinds = useContractKinds();
  const toggle = useSetContractKindDisabled();
  const remove = useDeleteContractKind();
  const [sheet, setSheet] = useState<{ open: boolean; kind?: ContractKindItem }>({ open: false });
  const [deleting, setDeleting] = useState<ContractKindItem | null>(null);

  const columns = useMemo<ColumnDef<ContractKindItem, unknown>[]>(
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
        id: 'usedFor',
        header: 'Dùng cho',
        cell: ({ row }) =>
          row.original.isAddendum ? (
            <Badge variant="info">Phụ lục</Badge>
          ) : (
            <Badge variant="neutral">Hợp đồng độc lập</Badge>
          ),
      },
      {
        accessorKey: 'description',
        header: 'Mô tả',
        cell: ({ row }) => <span className="text-ink-2">{row.original.description ?? '—'}</span>,
      },
      {
        id: 'usage',
        header: 'Đang dùng',
        meta: { align: 'right' },
        accessorFn: (k) => k.usageCount ?? 0,
        cell: ({ row }) => <span className="num">{row.original.usageCount ?? 0}</span>,
      },
      {
        id: 'status',
        header: 'Trạng thái',
        cell: ({ row }) =>
          row.original.disabled ? (
            <StatusBadge entity="season" status="disabled" />
          ) : (
            <StatusBadge entity="rule" status="active" />
          ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        meta: { align: 'right', className: 'w-10' },
        cell: ({ row }) => {
          const k = row.original;
          const n = k.usageCount ?? 0;
          return (
            <RowMenu
              label={`Thao tác cho loại ${k.name}`}
              items={[
                {
                  key: 'edit',
                  label: 'Sửa',
                  icon: Pencil,
                  onSelect: () => setSheet({ open: true, kind: k }),
                },
                {
                  key: 'toggle',
                  label: k.disabled ? 'Mở lại loại' : 'Khoá loại',
                  icon: k.disabled ? Power : CircleOff,
                  onSelect: () => toggle.mutate({ id: k.id, disabled: !k.disabled }),
                },
                {
                  key: 'delete',
                  label: 'Xoá',
                  icon: Trash2,
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => setDeleting(k),
                  disabledReason:
                    n > 0 ? `Đang dùng bởi ${n} hợp đồng/phụ lục — khoá loại thay vì xoá` : undefined,
                },
              ].map((i) => ({ ...i, hidden: !canEdit }))}
            />
          );
        },
      },
    ],
    [canEdit, toggle],
  );

  const addButton = canEdit && (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm loại hợp đồng
    </Button>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Loại hợp đồng và loại phụ lục dùng cho form hợp đồng NCC${canEdit ? '' : ' · chỉ xem'}`}
        actions={addButton}
      />
      <SettingsTabs />
      {kinds.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được loại hợp đồng"
          detail={kinds.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void kinds.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={kinds.data}
          isLoading={kinds.isLoading}
          getRowId={(k) => k.id}
          onRowClick={canEdit ? (kind) => setSheet({ open: true, kind }) : undefined}
          caption="Danh sách loại hợp đồng"
          empty={<EmptyState title="Chưa có loại hợp đồng nào." action={addButton || undefined} />}
        />
      )}
      {canEdit && (
        <ContractKindSheet
          open={sheet.open}
          kind={sheet.kind}
          kinds={kinds.data ?? []}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá loại ${deleting?.name ?? ''}?`}
        description="Chưa có hợp đồng hay phụ lục nào dùng loại này. Xoá xong không khôi phục được."
        confirmLabel="Xoá loại"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
