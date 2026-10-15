import { cn } from '@/lib/utils';

interface MarkupRangeBarProps {
  min: number;
  max: number;
  /** Markup thực tế (Phân tích markup / Báo cáo); bỏ trống = chỉ vẽ khoảng mục tiêu. */
  actual?: number | null;
  /** Thang tối đa của trục (%). */
  scale?: number;
  className?: string;
}

const pos = (value: number, scale: number) => `${Math.max(0, Math.min(100, (value / scale) * 100))}%`;

/** Thanh khoảng markup: nền sheet-2, khoảng mục tiêu chart-1, vạch thực tế (danger khi ngoài khoảng). */
export function MarkupRangeBar({ min, max, actual, scale, className }: MarkupRangeBarProps) {
  const top = scale ?? Math.max(30, Math.ceil(Math.max(max, actual ?? 0) / 5) * 5 + 5);
  const outside = actual !== null && actual !== undefined && (actual < min || actual > max);
  return (
    <div className={cn('grid gap-1', className)}>
      <svg
        className="h-2.5 w-full overflow-visible"
        role="img"
        aria-label={`Khoảng mục tiêu ${min}–${max}%${actual != null ? `, thực tế ${actual.toFixed(1).replace('.', ',')}%` : ''}`}
      >
        <rect x="0" y="2" width="100%" height="6" rx="3" className="fill-sheet-2" />
        <rect
          x={pos(min, top)}
          y="2"
          width={`${Math.max(0.5, ((max - min) / top) * 100)}%`}
          height="6"
          rx="3"
          className={outside ? 'fill-chart-1/40' : 'fill-chart-1'}
        />
        {actual !== null && actual !== undefined && (
          <rect
            x={pos(actual, top)}
            y="0"
            width="3"
            height="10"
            rx="1"
            transform="translate(-1.5 0)"
            className={outside ? 'fill-chart-5' : 'fill-chart-3'}
          />
        )}
      </svg>
      <div className="flex justify-between text-caption text-ink-3 tabular-nums">
        <span>0%</span>
        <span>{top}%</span>
      </div>
    </div>
  );
}
