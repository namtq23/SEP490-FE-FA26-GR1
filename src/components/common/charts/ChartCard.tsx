import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ChartCardProps {
  title: string;
  /** Tóm tắt cho trình đọc màn hình (aria-label của biểu đồ). */
  summary: string;
  /** Chú giải trên biểu đồ. */
  legend?: ReactNode;
  /** Cùng dữ liệu dạng bảng ("Xem dạng bảng"). */
  table?: ReactNode;
  footnote?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}

/** Khung biểu đồ (ChartCard): tiêu đề serif, chú giải, "Xem dạng bảng" hiện cùng dữ liệu bằng bảng. */
export function ChartCard({
  title,
  summary,
  legend,
  table,
  footnote,
  action,
  children,
  className,
  id,
}: ChartCardProps) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section
      id={id}
      aria-label={title}
      className={cn('flex flex-col gap-3 rounded-xl border border-rule bg-sheet p-5 shadow-card', className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-serif text-section text-ink">{title}</h2>
        <div className="flex items-center gap-2">
          {action}
          {table && (
            <Button variant="link" size="sm" onClick={() => setAsTable((v) => !v)} aria-pressed={asTable}>
              {asTable ? 'Xem biểu đồ' : 'Xem dạng bảng'}
            </Button>
          )}
        </div>
      </header>
      {asTable && table ? (
        table
      ) : (
        <>
          {legend && (
            <div className="flex flex-wrap items-center gap-4 text-caption text-ink-2">{legend}</div>
          )}
          <figure role="img" aria-label={summary} className="m-0">
            {children}
          </figure>
        </>
      )}
      {footnote && <p className="text-caption text-ink-3">{footnote}</p>}
    </section>
  );
}

const FILL = {
  'chart-1': 'fill-chart-1',
  'chart-3': 'fill-chart-3',
  'chart-4': 'fill-chart-4',
  'chart-5': 'fill-chart-5',
} as const;

/** Mục chú giải: ô màu (cột) hoặc nét (đường chart-2 / mục tiêu nét đứt). */
export function LegendItem({
  swatch,
  label,
}: {
  swatch: keyof typeof FILL | 'chart-2' | 'target';
  label: string;
}) {
  const shape =
    swatch === 'target' ? (
      <line
        x1="0"
        y1="6"
        x2="16"
        y2="6"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        className="stroke-chart-target"
      />
    ) : swatch === 'chart-2' ? (
      <line x1="0" y1="6" x2="16" y2="6" strokeWidth="2" className="stroke-chart-2" />
    ) : (
      <rect x="2" y="1" width="10" height="10" rx="2" className={FILL[swatch]} />
    );
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="16" height="12" aria-hidden>
        {shape}
      </svg>
      {label}
    </span>
  );
}
