import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatNumber } from '@/lib/format';
import { useCurrentExchangeRate } from '../../hooks/use-exchange-rates';

/**
 * Tỷ giá đang áp hôm nay (chỉ xem) — seller không nhập tỷ giá, báo giá mới tự lấy kỳ do Tổng quản cấu hình.
 * Chưa có kỳ → báo rõ để nhờ Tổng quản; BE cũng chặn lập báo giá khi đó.
 */
export function ExchangeRateReadout() {
  const current = useCurrentExchangeRate();
  if (current.isPending) return <Skeleton className="h-9 w-40" />;
  if (current.error) return <p className="text-caption text-danger">{current.error.message}</p>;
  const p = current.data.period;
  if (!p)
    return (
      <p role="alert" className="text-body-sm text-danger">
        Chưa có tỷ giá hôm nay — nhờ Tổng quản cấu hình ở Cấu hình › Tỷ giá.
      </p>
    );
  return (
    <p
      className="flex h-9 items-center rounded-md border border-rule bg-sheet-2 px-3 font-semibold text-ink tabular-nums"
      title={`Kỳ ${formatDate(p.validFrom)} – ${formatDate(p.validTo)}`}
    >
      {formatNumber(p.rate, p.rate % 1 ? 2 : 0)}
    </p>
  );
}
