import { formatNumber, formatPercent } from '@/lib/format';
import { percentMax, ticks } from './chart-scale';

/** Một phân khúc: khoảng markup mục tiêu và markup thực tế (báo giá đã xác nhận). */
export interface MarkupRow {
  key: string;
  label: string;
  targetMinPct: number;
  targetMaxPct: number;
  actualPct: number | null;
  quotesCount: number;
}

const H = 240;
const M = { top: 16, right: 16, bottom: 30, left: 40 };
const PH = H - M.top - M.bottom;

/** Cột markup thực tế theo phân khúc; khoảng mục tiêu = hai vạch vàng nét đứt (tối thiểu/tối đa). Đạt = chart-4, dưới = chart-5. */
export function SegmentMarkupChart({
  rows,
  onSelect,
  width: W = 640,
}: {
  rows: MarkupRow[];
  onSelect?: (key: string) => void;
  /** Bề rộng hệ toạ độ (viewBox) ~ bề rộng hiển thị. */
  width?: number;
}) {
  const PW = W - M.left - M.right;
  const top = percentMax(
    rows.flatMap((r) => [r.targetMaxPct, r.actualPct ?? 0]),
    20,
  );
  const slot = PW / Math.max(1, rows.length);
  const bar = Math.min(48, slot * 0.4);
  const y = (v: number) => M.top + PH - (Math.max(0, v) / top) * PH;
  const tickCount = top / 5 > 6 ? 4 : top / 5;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" fontSize={11}>
      {ticks(top, tickCount).map((t) => (
        <g key={t}>
          <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className="stroke-chart-grid" />
          <text x={M.left - 6} y={y(t) + 4} textAnchor="end" className="fill-ink-3">
            {formatNumber(t)}%
          </text>
        </g>
      ))}
      {rows.map((r, i) => {
        const cx = M.left + slot * i + slot / 2;
        const below = r.actualPct !== null && r.actualPct < r.targetMinPct;
        const label = `${r.label}: thực tế ${r.actualPct === null ? 'chưa có số' : formatPercent(r.actualPct)}, mục tiêu ${r.targetMinPct}–${r.targetMaxPct}%`;
        return (
          <g
            key={r.key}
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={label}
            className={
              onSelect
                ? 'cursor-pointer outline-none [&:focus-visible>rect:first-of-type]:stroke-ring'
                : undefined
            }
            onClick={() => onSelect?.(r.key)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect?.(r.key))}
          >
            <title>{label}</title>
            <rect
              x={M.left + slot * i + 2}
              y={M.top}
              width={slot - 4}
              height={PH}
              fill="transparent"
              strokeWidth={1.5}
            />
            {r.actualPct !== null && (
              <rect
                x={cx - bar / 2}
                y={y(r.actualPct)}
                width={bar}
                height={M.top + PH - y(r.actualPct)}
                rx={2}
                className={below ? 'fill-chart-5' : 'fill-chart-4'}
              />
            )}
            {[r.targetMinPct, r.targetMaxPct].map((t) => (
              <line
                key={t}
                x1={cx - slot * 0.38}
                x2={cx + slot * 0.38}
                y1={y(t)}
                y2={y(t)}
                strokeWidth={1.5}
                strokeDasharray="5 3"
                className="stroke-chart-target"
              />
            ))}
            <text x={cx + slot * 0.38} y={y(r.targetMaxPct) - 4} textAnchor="end" className="fill-gold-ink">
              {r.targetMinPct}–{r.targetMaxPct}%
            </text>
            {r.actualPct !== null && (
              <text x={cx} y={y(r.actualPct) - 5} textAnchor="middle" className="fill-ink font-semibold">
                {formatPercent(r.actualPct)}
              </text>
            )}
            <text x={cx} y={H - 10} textAnchor="middle" className="fill-ink-2">
              {r.label}
            </text>
          </g>
        );
      })}
      <line x1={M.left} x2={W - M.right} y1={M.top + PH} y2={M.top + PH} className="stroke-rule-strong" />
    </svg>
  );
}
