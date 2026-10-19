import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Chênh lệch điểm so với lần trước: "▲0,25" (success) · "▼1" (danger) · "=" — mũi tên + số, không chỉ màu.
 */
export function ScoreDelta({
  delta,
  decimals = 0,
  className,
}: {
  delta: number | null;
  decimals?: number;
  className?: string;
}) {
  if (delta === null) return <span className={cn('text-caption text-ink-3', className)}>—</span>;
  if (delta === 0)
    return (
      <span className={cn('text-caption text-ink-3', className)} aria-label="Không đổi so với lần trước">
        =
      </span>
    );
  const up = delta > 0;
  const text = formatNumber(Math.abs(delta), decimals);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-caption font-semibold tabular-nums',
        up ? 'text-success' : 'text-danger',
        className,
      )}
      aria-label={`${up ? 'Tăng' : 'Giảm'} ${text} so với lần trước`}
    >
      <span aria-hidden>{up ? '▲' : '▼'}</span>
      {text}
    </span>
  );
}
