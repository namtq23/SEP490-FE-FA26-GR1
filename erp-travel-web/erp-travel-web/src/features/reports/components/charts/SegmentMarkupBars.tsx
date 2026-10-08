import { TriangleAlert } from 'lucide-react';
import { MarkupRangeBar, type MarkupRow } from '@/components/common/charts';
import { formatPercent } from '@/lib/format';

/** Markup thực tế vs khoảng mục tiêu theo phân khúc (S23): dưới mức tối thiểu → khối gold-wash + chữ cảnh báo. */
export function SegmentMarkupBars({ rows }: { rows: MarkupRow[] }) {
  const scale = Math.max(
    30,
    ...rows.map((r) => Math.ceil(Math.max(r.targetMaxPct, r.actualPct ?? 0) / 5) * 5 + 5),
  );
  return (
    <ul className="grid gap-3">
      {rows.map((r) => {
        const below = r.actualPct !== null && r.actualPct < r.targetMinPct;
        return (
          <li
            key={r.key}
            className={`grid gap-1.5 rounded-md border px-4 py-3 ${below ? 'border-gold bg-gold-wash' : 'border-rule bg-sheet-2/60'}`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-table">
              <span className="inline-flex items-center gap-1.5 text-ink">
                {below && <TriangleAlert aria-hidden className="size-4 text-gold" strokeWidth={1.75} />}
                {r.label}
              </span>
              <span className="num">
                <span className={below ? 'font-semibold text-danger' : 'font-semibold text-primary-ink'}>
                  {r.actualPct === null ? 'Chưa có số' : formatPercent(r.actualPct)}
                </span>{' '}
                <span className="text-caption text-ink-3">
                  (mục tiêu {r.targetMinPct}–{r.targetMaxPct}% · {r.quotesCount} báo giá)
                </span>
              </span>
            </div>
            <MarkupRangeBar min={r.targetMinPct} max={r.targetMaxPct} actual={r.actualPct} scale={scale} />
            {below && <p className="text-caption text-gold-ink">Dưới khoảng mục tiêu tối thiểu</p>}
          </li>
        );
      })}
    </ul>
  );
}
