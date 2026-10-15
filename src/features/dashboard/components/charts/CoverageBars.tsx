import { formatNumber } from '@/lib/format';
import type { CoverageView } from '../../services/dashboard.types';

const pctText = (pct: number) => `${formatNumber(Math.round(pct))}%`;

/**
 * Độ phủ giá theo khu vực: thanh ngang chart-1 trên nền sheet-2, mục tiêu là đường nét đứt gold
 * (chart-target). Số "đã duyệt/tổng" hiện cạnh thanh nên dữ liệu đọc được không cần màu.
 */
export function CoverageBars({ coverage, compact }: { coverage: CoverageView; compact?: boolean }) {
  const target = coverage.targetPct;
  return (
    <figure
      className="flex flex-col gap-3"
      aria-label={`Độ phủ ${coverage.seasonName}: ${pctText(coverage.pct)}, mục tiêu ${target}%`}
    >
      <ul className="flex flex-col gap-2.5">
        {coverage.rows.map((row) => (
          <li
            key={row.regionId}
            className={compact ? 'grid grid-cols-[6rem_1fr_3rem] items-center gap-3' : 'flex flex-col gap-1'}
          >
            <span
              className={
                compact ? 'truncate text-table text-ink' : 'flex justify-between text-table text-ink'
              }
            >
              {row.regionName}
              {!compact && <span className="font-semibold tabular-nums">{pctText(row.pct)}</span>}
            </span>
            <svg
              viewBox="0 0 100 8"
              preserveAspectRatio="none"
              className="h-2 w-full overflow-visible"
              aria-hidden="true"
            >
              <rect x="0" y="1" width="100" height="6" rx="1" className="fill-sheet-2" />
              <rect x="0" y="1" width={Math.min(100, row.pct)} height="6" rx="1" className="fill-chart-1" />
              <line
                x1={target}
                x2={target}
                y1="-2"
                y2="10"
                vectorEffect="non-scaling-stroke"
                className="chart-target-line"
              />
            </svg>
            {compact && (
              <span className="text-right text-table text-ink-2 tabular-nums">
                {row.approved}/{row.total}
              </span>
            )}
          </li>
        ))}
      </ul>
      <figcaption className="flex items-center justify-between border-t border-rule-strong pt-2 text-table">
        <span className="font-semibold text-ink">
          Tổng {coverage.approved}/{coverage.total} NCC
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-caption text-gold-ink">
            <svg viewBox="0 0 16 2" className="h-0.5 w-4" aria-hidden="true">
              <line x1="0" x2="16" y1="1" y2="1" className="chart-target-line" />
            </svg>
            Mục tiêu {target}%
          </span>
          <span className="font-semibold text-ink tabular-nums">{pctText(coverage.pct)}</span>
        </span>
      </figcaption>
    </figure>
  );
}
