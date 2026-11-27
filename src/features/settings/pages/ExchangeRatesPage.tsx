import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
      ) : !rates.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {warning && <Banner variant="warning" title={warning} />}
          <div className="overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khoảng ngày</TableHead>
                  <TableHead className="text-right">Tỷ giá (VND/USD)</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ghi chú</TableHead>
                  <TableHead>Cập nhật</TableHead>
                  {canEdit && <TableHead className="w-24" aria-label="Thao tác" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rates.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canEdit ? 6 : 5} className="py-8 text-center text-ink-3">
                      Chưa có kỳ tỷ giá nào.
                    </TableCell>
                  </TableRow>
                ) : (
                  rates.data.map((p) => {
                    const st = STATE[periodState(p, now)];
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {formatDate(p.validFrom)} – {formatDate(p.validTo)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatNumber(p.rate, p.rate % 1 ? 2 : 0)}
                        </TableCell>
                        <TableCell>
                          <span className={`rounded-full px-2 py-0.5 text-caption ${st.className}`}>
                            {st.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-ink-2">{p.note ?? '—'}</TableCell>
                        <TableCell className="text-caption whitespace-nowrap text-ink-3">
                          {formatDateTime(p.updatedAt)}
                          {p.updatedByName && ` · ${p.updatedByName}`}
                        </TableCell>
                        {canEdit && (
                          <TableCell className="text-right whitespace-nowrap">
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Sửa kỳ tỷ giá"
                              onClick={() => setDialog({ open: true, period: p })}
                            >
                              <Pencil aria-hidden />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Xoá kỳ tỷ giá"
                              onClick={() => setDeleting(p)}
                            >
                              <Trash2 aria-hidden />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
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
