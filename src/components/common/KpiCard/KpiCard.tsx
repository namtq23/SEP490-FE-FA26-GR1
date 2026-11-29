import { ArrowDownRight, ArrowUpRight, ChevronRight, Minus } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { kpiDelta, kpiValue, type KpiUnit } from './kpi-format';

interface KpiCardProps {
  label: string;
  /** null = chưa có số trong kỳ → "—". */
  value: number | null;
  unit: KpiUnit;
  /** Số lẻ cố định cho usd/percent (Báo cáo: 68.420,00 US$ · 38,9%). */
  fractionDigits?: number;
  /** Đơn vị chữ sau số, vd "bảng giá". */
  suffix?: string;
  /** Giá trị kỳ trước để tính chênh lệch; bỏ trống = không hiện chênh lệch. */
  previous?: number | null;
  /** Chiều tốt của chênh lệch (thời gian duyệt: giảm là tốt). */
  better?: 'up' | 'down';
  /** Cả thẻ là liên kết (vd Báo cáo lọc sẵn chỉ số + kỳ). */
  to?: string;
  /** Chú thích dưới số (sau chênh lệch nếu có), vd "mục tiêu 90%", "Chưa có báo giá nào trong 11/2026". */
  note?: string;
  /** `bottom`: số dồn xuống đáy thẻ, chú thích nằm cùng dòng với số (thẻ không bị trống phía dưới). */
  layout?: 'stack' | 'bottom';
  className?: string;
}

/**
 * Thẻ KPI (DESIGN `kpi-card`, EXPERIENCE `StatCard`): nhãn label, con số serif `figure-lg` + đơn vị nhỏ,
 * chênh lệch kỳ trước có mũi tên + chữ (success/danger theo chiều tốt); cả thẻ là liên kết khi có `to`.
 */
export function KpiCard({
  label,
  value,
  unit,
  fractionDigits,
  suffix,
  previous,
  better,
  to,
  note,
  layout = 'stack',
  className,
}: KpiCardProps) {
  const bottom = layout === 'bottom';
  const shown = kpiValue(value, unit, fractionDigits);
  const delta = kpiDelta(value, previous, unit, better);
  const Icon =
    !delta || delta.direction === 'flat' ? Minus : delta.direction === 'up' ? ArrowUpRight : ArrowDownRight;
  const unitText = shown.unit ?? suffix;
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-label text-ink-3">{label}</span>
        {to && (
          <ChevronRight
            aria-hidden
            className="size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        )}
      </span>
      <span className={cn('flex flex-wrap items-baseline gap-x-1.5', bottom && 'mt-auto')}>
        <span className="font-serif text-figure-lg text-ink tabular-nums">{shown.text}</span>
        {unitText && value !== null && <span className="text-caption text-ink-3">{unitText}</span>}
        {bottom && note && <span className="ml-1 text-caption text-ink-3">{note}</span>}
      </span>
      {delta && (
        <span
          className={cn(
            'inline-flex items-center gap-1 text-caption',
            delta.tone === 'good' ? 'text-success' : delta.tone === 'bad' ? 'text-danger' : 'text-ink-3',
          )}
        >
          <Icon aria-hidden className="size-3.5" />
          <span className="sr-only">{delta.label}</span>
          <span aria-hidden>{delta.text}</span>
        </span>
      )}
      {!bottom && note && <span className="text-caption text-ink-3">{note}</span>}
    </>
  );
  const classes = cn(
    'group flex min-h-32 flex-col gap-1.5 rounded-md border border-rule bg-sheet p-4 transition-colors',
    to && 'hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-ring',
    className,
  );
  return to ? (
    <Link to={to} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Tên code theo EXPERIENCE (`StatCard`) — cùng component với `kpi-card` của DESIGN. */
export const StatCard = KpiCard;
