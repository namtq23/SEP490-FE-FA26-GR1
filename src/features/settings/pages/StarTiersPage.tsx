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
import { SettingsTabs } from '../components/SettingsTabs';
import { StarTierSheet } from '../components/star-tiers/StarTierSheet';
import { useCatalogUsage, useDeleteStarTier, useStarTiers } from '../hooks/use-catalog';
import { EQUIVALENT_TIER_LABELS, type StarTier } from '../services/catalog.types';

/** Cấu hình › Hạng sao: 3★, 4★, 5★ quốc tế, 5★ local, 5★ gần ngưỡng (hạng tương đương để so sánh). */
export function StarTiersPage() {
  const { can } = usePermissions();
  const canEdit = can('catalog.edit');
  const tiers = useStarTiers();
  const usage = useCatalogUsage();
  const remove = useDeleteStarTier();
  const [sheet, setSheet] = useState<{ open: boolean; tier?: StarTier }>({ open: false });
  const [deleting, setDeleting] = useState<StarTier | null>(null);
  const hotels = usage.data?.starTiers;

  const columns = useMemo<ColumnDef<StarTier, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Mã',
        cell: ({ row }) => <span className="font-mono text-mono text-ink-2">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Tên hạng',
        cell: ({ row }) => <span className="font-semibold text-ink">{row.original.name}</span>,
      },
      { accessorKey: 'stars', header: 'Số sao', cell: ({ row }) => `${row.original.stars}★` },
      {
        id: 'equivalent',
        header: 'Hạng tương đương',
        cell: ({ row }) => EQUIVALENT_TIER_LABELS[row.original.equivalentTier],
      },
      {
        id: 'hotels',
        header: 'Khách sạn dùng',
        meta: { align: 'right' },
        accessorFn: (t) => hotels?.[t.id] ?? 0,
        cell: ({ row }) => <span className="num">{hotels?.[row.original.id] ?? 0}</span>,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        meta: { align: 'right', className: 'w-10' },
        cell: ({ row }) => {
          const t = row.original;
          const n = hotels?.[t.id] ?? 0;
          return (
            <RowMenu
              label={`Thao tác cho hạng ${t.name}`}
              items={[
                {
                  key: 'edit',
                  label: 'Sửa',
                  icon: Pencil,
                  onSelect: () => setSheet({ open: true, tier: t }),
                },
                {
                  key: 'delete',
                  label: 'Xoá',
                  icon: Trash2,
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => setDeleting(t),
                  disabledReason: n > 0 ? `Đang dùng bởi ${n} khách sạn` : undefined,
                },
              ].map((i) => ({ ...i, hidden: !canEdit }))}
            />
          );
        },
      },
    ],
    [hotels, canEdit],
  );

  const addButton = canEdit && (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm hạng sao
    </Button>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Hạng sao và hạng tương đương để so sánh khách sạn cùng hạng${canEdit ? '' : ' · chỉ xem'}`}
        actions={addButton}
      />
      <SettingsTabs />
      {tiers.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được hạng sao"
          detail={tiers.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void tiers.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={tiers.data}
          isLoading={tiers.isLoading}
          getRowId={(t) => t.id}
          onRowClick={canEdit ? (tier) => setSheet({ open: true, tier }) : undefined}
          caption="Danh sách hạng sao"
          empty={<EmptyState title="Chưa có hạng sao nào." action={addButton || undefined} />}
        />
      )}
      {canEdit && (
        <StarTierSheet
          open={sheet.open}
          tier={sheet.tier}
          tiers={tiers.data ?? []}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá hạng ${deleting?.name ?? ''}?`}
        description="Chưa có khách sạn nào dùng hạng này. Xoá xong không khôi phục được."
        confirmLabel="Xoá hạng"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
