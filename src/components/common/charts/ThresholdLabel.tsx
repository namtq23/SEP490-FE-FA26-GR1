import { THRESHOLD_LINE_HEIGHT } from './chart-scale';

interface ThresholdLabelProps {
  /** Mép trái lề phải (ngay sau vùng vẽ). */
  x: number;
  /** Baseline dòng cuối — từ `thresholdLabelLayout`. */
  baseline: number;
  /** Vd ["Sàn 12%"] hoặc ["Mục tiêu", "15%"]. */
  lines: string[];
}

/** Nhãn gold-ink của đường ngưỡng/mục tiêu (DESIGN › chart), đặt ở lề phải ngoài vùng vẽ. */
export function ThresholdLabel({ x, baseline, lines }: ThresholdLabelProps) {
  const first = baseline - (lines.length - 1) * THRESHOLD_LINE_HEIGHT;
  return (
    <text x={x} y={first} className="fill-gold-ink font-semibold">
      {lines.map((line, i) => (
        <tspan key={`${i}-${line}`} x={x} dy={i === 0 ? 0 : THRESHOLD_LINE_HEIGHT}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
