import {
  axisMoney,
  niceCeil,
  overlapsBand,
  percentDomain,
  thresholdLabelLayout,
  ThresholdLabel,
  useChartWidth,
} from '@/components/common/charts';
import { formatMoney, formatNumber } from '@/lib/format';
import type { MonthlyPoint } from '../../services/dashboard.types';

const H = 240;
/** Lề phải đủ cho nhãn trục % và nhãn "Sàn 12%" đặt ngoài vùng vẽ. */
const M = { top: 14, right: 60, bottom: 28, left: 44 };
const PLOT_H = H - M.top - M.bottom;

const pctLabel = (v: number) =>
  `${formatNumber(Math.round(v * 10) / 10, Number.isInteger(Math.round(v * 10) / 10) ? 0 : 1)}%`;

/**
 * Doanh thu (cột chart-1, trục trái US$) & lãi gộp % (đường chart-3, trục phải) theo tháng; sàn lãi gộp là
 * đường nét đứt gold, nhãn "Sàn 12%" ở lề phải ngoài vùng vẽ (thay nhãn trục % trùng chỗ) nên không đè lên
 * điểm lãi gộp của tháng cuối. Lưới ngang chart-grid, không lưới dọc (DESIGN › chart).
 */
export function RevenueChart({ points, floorPct }: { points: MonthlyPoint[]; floorPct: number | null }) {
  const [frameRef, W] = useChartWidth(600);
  const PLOT_W = W - M.left - M.right;
  const maxRevenue = niceCeil(Math.max(0, ...points.map((p) => p.revenueUsd)) || 10_000);
  const margins = points.flatMap((p) => (p.marginPct === null ? [] : [p.marginPct]));
  const [lo, hi] = percentDomain(margins, floorPct);
  const slot = PLOT_W / points.length;
  const barW = Math.min(44, slot * 0.55);
  const yRev = (v: number) => M.top + PLOT_H - (v / maxRevenue) * PLOT_H;
  const yPct = (v: number) => M.top + PLOT_H - ((v - lo) / (hi - lo)) * PLOT_H;
  const cx = (i: number) => M.left + slot * i + slot / 2;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const floor = floorPct === null ? null : thresholdLabelLayout(yPct(floorPct), 1, M.top);

  let path = '';
  points.forEach((p, i) => {
    if (p.marginPct === null) return;
    const prevNull = i === 0 || points[i - 1].marginPct === null;
    path += `${prevNull ? 'M' : 'L'}${cx(i)} ${yPct(p.marginPct)} `;
  });

  const summary = points
    .map(
      (p) =>
        `${p.label}: ${formatMoney(p.revenueUsd, 'USD')}${p.marginPct === null ? '' : `, lãi gộp ${pctLabel(p.marginPct)}`}`,
    )
    .join('; ');

  return (
    <div ref={frameRef}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Doanh thu và lãi gộp theo tháng. ${summary}`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={M.left}
              x2={W - M.right}
              y1={yRev(maxRevenue * t)}
              y2={yRev(maxRevenue * t)}
              className="stroke-chart-grid"
              strokeWidth="1"
            />
            <text
              x={M.left - 6}
              y={yRev(maxRevenue * t) + 4}
              textAnchor="end"
              className="fill-ink-3 text-caption"
            >
              {axisMoney(maxRevenue * t)}
            </text>
            {!(floor && overlapsBand(yRev(maxRevenue * t), floor.band)) && (
              <text x={W - M.right + 6} y={yRev(maxRevenue * t) + 4} className="fill-ink-3 text-caption">
                {pctLabel(lo + (hi - lo) * t)}
              </text>
            )}
          </g>
        ))}
        {points.map((p, i) => (
          <g key={p.month}>
            <title>{`${p.label}: doanh thu ${formatMoney(p.revenueUsd, 'USD')}${p.marginPct === null ? '' : ` · lãi gộp ${pctLabel(p.marginPct)}`}`}</title>
            {p.revenueUsd > 0 && (
              <rect
                x={cx(i) - barW / 2}
                y={yRev(p.revenueUsd)}
                width={barW}
                height={yRev(0) - yRev(p.revenueUsd)}
                rx="2"
                className="fill-chart-1"
              />
            )}
            <text x={cx(i)} y={H - 8} textAnchor="middle" className="fill-ink-3 text-caption">
              {p.label}
            </text>
          </g>
        ))}
        {floorPct !== null && floor && (
          <g className="text-caption">
            <line
              x1={M.left}
              x2={W - M.right}
              y1={yPct(floorPct)}
              y2={yPct(floorPct)}
              className="chart-target-line"
            />
            <ThresholdLabel
              x={W - M.right + 6}
              baseline={floor.baseline}
              lines={[`Sàn ${pctLabel(floorPct)}`]}
            />
          </g>
        )}
        <path d={path} fill="none" strokeWidth="2" className="stroke-chart-3" />
        {points.map((p, i) =>
          p.marginPct === null ? null : (
            <circle
              key={p.month}
              cx={cx(i)}
              cy={yPct(p.marginPct)}
              r="3.5"
              strokeWidth="1.5"
              className="fill-sheet stroke-chart-3"
            />
          ),
        )}
      </svg>
    </div>
  );
}

/** Cùng dữ liệu dạng bảng ("Xem dạng bảng"). */
export function RevenueTable({ points }: { points: MonthlyPoint[] }) {
  return (
    <table className="data-table w-full border-collapse">
      <caption className="sr-only">Doanh thu và lãi gộp theo tháng</caption>
      <thead>
        <tr>
          <th scope="col" className="px-3 text-left">
            Tháng
          </th>
          <th scope="col" className="px-3 text-right">
            Doanh thu
          </th>
          <th scope="col" className="px-3 text-right">
            Lãi gộp
          </th>
        </tr>
      </thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.month}>
            <td className="px-3">{p.label}</td>
            <td className="num px-3">{formatMoney(p.revenueUsd, 'USD')}</td>
            <td className="num px-3">{p.marginPct === null ? '—' : pctLabel(p.marginPct)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
