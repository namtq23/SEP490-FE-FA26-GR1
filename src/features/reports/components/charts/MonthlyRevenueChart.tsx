import {
  niceMax,
  overlapsBand,
  percentMax,
  thresholdLabelLayout,
  ThresholdLabel,
  ticks,
  useChartWidth,
} from '@/components/common/charts';
import { formatMoney, formatNumber, formatPercent } from '@/lib/format';
import type { MonthPoint } from '../../services/report.types';

interface MonthlyRevenueChartProps {
  data: MonthPoint[];
  /** Mục tiêu lãi gộp % (đường vàng nét đứt trên chuỗi lãi gộp %). */
  targetPct: number;
  selectedMonth?: string;
  onSelectMonth?: (month: string) => void;
}

const H = 260;
/** Lề phải đủ cho nhãn trục % và nhãn "Mục tiêu / 15%" đặt ngoài vùng vẽ. */
const M = { top: 18, right: 56, bottom: 28, left: 60 };
const PH = H - M.top - M.bottom;

/**
 * Doanh thu & lãi gộp theo tháng (cột chart-1 / chart-3, trục trái US$) + lãi gộp % (đường chart-2, trục phải)
 * với đường mục tiêu nét đứt chart-target trên trục %; nhãn mục tiêu ở lề phải ngoài vùng vẽ (thay nhãn trục %
 * trùng chỗ) nên không đè điểm lãi gộp tháng cuối. viewBox = bề rộng hiển thị → chữ trục giữ 11px.
 * Bấm cột → lọc bảng chi tiết theo tháng.
 */
export function MonthlyRevenueChart({
  data,
  targetPct,
  selectedMonth,
  onSelectMonth,
}: MonthlyRevenueChartProps) {
  const [frameRef, W] = useChartWidth(600);
  const PW = W - M.left - M.right;
  const usdMax = niceMax(Math.max(...data.map((d) => d.revenueUsd)), 1000);
  const pctTop = percentMax([...data.map((d) => d.marginPct), targetPct]);
  const slot = PW / data.length;
  const bar = Math.min(26, slot * 0.3);
  const yUsd = (v: number) => M.top + PH - (v / usdMax) * PH;
  const yPct = (v: number) => M.top + PH - (Math.max(0, v) / pctTop) * PH;
  const cx = (i: number) => M.left + slot * i + slot / 2;
  const withRevenue = data.map((d, i) => ({ d, i })).filter(({ d }) => d.revenueUsd > 0);
  const linePoints = withRevenue.map(({ d, i }) => `${cx(i)},${yPct(d.marginPct)}`).join(' ');
  const target = thresholdLabelLayout(yPct(targetPct), 2, M.top);

  return (
    <div ref={frameRef}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" fontSize={11}>
        {ticks(usdMax).map((t) => (
          <g key={t}>
            <line x1={M.left} x2={W - M.right} y1={yUsd(t)} y2={yUsd(t)} className="stroke-chart-grid" />
            <text x={M.left - 6} y={yUsd(t) + 4} textAnchor="end" className="fill-ink-3">
              {formatNumber(t)}
            </text>
          </g>
        ))}
        {ticks(pctTop, pctTop / 5 > 6 ? 4 : pctTop / 5)
          .filter((t) => !overlapsBand(yPct(t), target.band))
          .map((t) => (
            <text key={t} x={W - M.right + 6} y={yPct(t) + 4} className="fill-ink-3">
              {formatNumber(t)}%
            </text>
          ))}
        <text x={M.left - 6} y={10} textAnchor="end" className="fill-ink-3">
          US$
        </text>
        {data.map((d, i) => {
          const dim = selectedMonth && selectedMonth !== d.month;
          const label = `${d.label}: doanh thu ${formatMoney(d.revenueUsd, 'USD')}, lãi gộp ${formatMoney(d.grossMarginUsd, 'USD')} (${formatPercent(d.marginPct)}), ${d.confirmedCount} báo giá xác nhận`;
          return (
            <g
              key={d.month}
              role="button"
              tabIndex={0}
              aria-label={label}
              aria-pressed={selectedMonth === d.month}
              className="cursor-pointer outline-none [&:focus-visible>rect:first-of-type]:stroke-ring"
              opacity={dim ? 0.45 : 1}
              onClick={() => onSelectMonth?.(d.month)}
              onKeyDown={(e) =>
                (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelectMonth?.(d.month))
              }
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
              <rect
                x={cx(i) - bar - 1}
                y={yUsd(d.revenueUsd)}
                width={bar}
                height={Math.max(0, M.top + PH - yUsd(d.revenueUsd))}
                rx={2}
                className="fill-chart-1"
              />
              <rect
                x={cx(i) + 1}
                y={yUsd(Math.max(0, d.grossMarginUsd))}
                width={bar}
                height={Math.max(0, M.top + PH - yUsd(Math.max(0, d.grossMarginUsd)))}
                rx={2}
                className="fill-chart-3"
              />
              <text
                x={cx(i)}
                y={H - 8}
                textAnchor="middle"
                className={selectedMonth === d.month ? 'fill-ink font-semibold' : 'fill-ink-3'}
              >
                {d.label}
              </text>
            </g>
          );
        })}
        <line
          x1={M.left}
          x2={W - M.right}
          y1={yPct(targetPct)}
          y2={yPct(targetPct)}
          strokeWidth={1.5}
          strokeDasharray="6 4"
          className="stroke-chart-target"
        />
        <ThresholdLabel
          x={W - M.right + 6}
          baseline={target.baseline}
          lines={['Mục tiêu', `${formatNumber(targetPct)}%`]}
        />
        {withRevenue.length > 1 && (
          <polyline points={linePoints} fill="none" strokeWidth={2} className="stroke-chart-2" />
        )}
        {withRevenue.map(({ d, i }) => (
          <circle
            key={d.month}
            cx={cx(i)}
            cy={yPct(d.marginPct)}
            r={3.5}
            strokeWidth={2}
            className="fill-sheet stroke-chart-2"
          />
        ))}
        <line x1={M.left} x2={W - M.right} y1={M.top + PH} y2={M.top + PH} className="stroke-rule-strong" />
      </svg>
    </div>
  );
}
