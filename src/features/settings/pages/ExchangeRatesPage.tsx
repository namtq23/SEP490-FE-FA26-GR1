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
import { today } from '@/lib/clock';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import { canManageExchangeRates } from '@/lib/permissions';
import { ExchangeRateDialog } from '../components/exchange-rates/ExchangeRateDialog';
import { SettingsTabs } from '../components/SettingsTabs';
import { useDeleteExchangeRate, useExchangeRates } from '../hooks/use-exchange-rates';
import type { ExchangeRatePeriod } from '../services/exchange-rates.api';
import { coverageWarning, periodState } from '../utils/exchange-rate';

const STATE = {
  current: { label: 'Đang áp dụng', className: 'bg-success-wash text-success' },
  upcoming: { label: 'Sắp áp dụng', className: 'bg-primary-wash text-primary-ink' },
  past: { label: 'Đã hết hạn', className: 'bg-sheet-2 text-ink-3' },
} as const;

/**
 * Cấu hình › Tỷ giá (issue #119): Tổng quản khai báo tỷ giá VND/USD theo khoảng ngày; báo giá lập trong kỳ
 * nào lấy tỷ giá kỳ đó và giữ nguyên về sau. Seller chỉ xem, không nhập tỷ giá khi lập báo giá.
 */
export function ExchangeRatesPage() {
  const { user, codes } = usePermissions();
  const canEdit = canManageExchangeRates(user, codes);
  const rates = useExchangeRates();
  const remove = useDeleteExchangeRate();
  const [dialog, setDialog] = useState<{ open: boolean; period?: ExchangeRatePeriod }>({ open: false });
  const [deleting, setDeleting] = useState<ExchangeRatePeriod | null>(null);
  const now = today();
  const warning = rates.data && canEdit ? coverageWarning(rates.data, now) : null;

  const columns = useMemo<ColumnDef<ExchangeRatePeriod, unknown>[]>(
    () => [
      {
        id: 'range',
        header: 'Khoảng ngày',
        accessorFn: (p) => p.validFrom,
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => (
          <span className="num">
            {formatDate(row.original.validFrom)} – {formatDate(row.original.validTo)}
          </span>
        ),
      },
      {
        accessorKey: 'rate',
        header: 'Tỷ giá (VND/USD)',
        meta: { align: 'right', headerAlign: 'right' },
        cell: ({ row }) => (
          <span className="num font-semibold text-ink">
            {formatNumber(row.original.rate, row.original.rate % 1 ? 2 : 0)}
          </span>
        ),
      },
      {
        id: 'state',
        header: 'Trạng thái',
        accessorFn: (p) => periodState(p, now),
        cell: ({ row }) => {
          const st = STATE[periodState(row.original, now)];
          return <span className={`rounded-full px-2 py-0.5 text-caption ${st.className}`}>{st.label}</span>;
        },
      },
      { id: 'note', header: 'Ghi chú', accessorFn: (p) => p.note ?? '', cell: ({ row }) => row.original.note ?? '—' },
      {
        accessorKey: 'updatedAt',
        header: 'Cập nhật',
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => (
          <span className="text-caption text-ink-3">
            {formatDateTime(row.original.updatedAt)}
            {row.original.updatedByName && ` · ${row.original.updatedByName}`}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        meta: { align: 'right', className: 'w-10' },
        cell: ({ row }) => {
          const p = row.original;
          return (
            <RowMenu
              label={`Thao tác cho kỳ ${formatDate(p.validFrom)} – ${formatDate(p.validTo)}`}
              items={[
                { key: 'edit', label: 'Sửa', icon: Pencil, onSelect: () => setDialog({ open: true, period: p }) },
                {
                  key: 'delete',
                  label: 'Xoá',
                  icon: Trash2,
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => setDeleting(p),
                },
              ].map((i) => ({ ...i, hidden: !canEdit }))}
            />
          );
        },
      },
    ],
    [canEdit, now],
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Cấu hình"
        description={`Tỷ giá VND/USD theo kỳ${canEdit ? '' : ' · chỉ xem'}`}
        actions={
          canEdit && (
            <Button onClick={() => setDialog({ open: true })}>
              <Plus aria-hidden /> Thêm kỳ tỷ giá
            </Button>
          )
        }
      />
      <SettingsTabs />
      {rates.error ? (
        <Banner variant="danger" title="Chưa tải được tỷ giá" detail={rates.error.message} />
      ) : (
        <>
          {warning && <Banner variant="warning" title={warning} />}
          <DataTable
            columns={columns}
            data={rates.data}
            isLoading={rates.isLoading}
            getRowId={(p) => String(p.id)}
            onRowClick={canEdit ? (period) => setDialog({ open: true, period }) : undefined}
            caption="Danh sách kỳ tỷ giá"
            empty={<EmptyState title="Chưa có kỳ tỷ giá nào." />}
          />
        </>
      )}
      {canEdit && (
        <ExchangeRateDialog
          open={dialog.open}
          period={dialog.period}
          onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá kỳ tỷ giá?"
        description={
          deleting &&
          `${formatDate(deleting.validFrom)} – ${formatDate(deleting.validTo)}: ${formatNumber(deleting.rate)} VND/USD. ` +
            'Báo giá đã lập giữ nguyên tỷ giá cũ.'
        }
        confirmLabel="Xoá"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </div>
  );
}
