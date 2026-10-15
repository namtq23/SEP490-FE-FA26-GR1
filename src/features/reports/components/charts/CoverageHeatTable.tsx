import { Check, TriangleAlert } from 'lucide-react';
import { formatPercent } from '@/lib/format';
import type { Region, Season } from '@/features/settings/services/catalog.types';
import type { CoverageCell } from '../../services/report.types';

interface CoverageHeatTableProps {
  regions: Region[];
  seasons: Season[];
  cells: CoverageCell[];
  /** Mùa của thẻ KPI (cột được nhấn). */
  highlightSeasonId?: string;
}

/** Ô nhiệt theo bậc: 100% · ≥75% · ≥50% · <50% (cảnh báo gold-wash). Luôn kèm số + icon, không chỉ màu. */
function tone(pct: number): string {
  if (pct >= 100) return 'bg-chart-1/25 font-semibold text-ink';
  if (pct >= 75) return 'bg-chart-1/15 text-ink';
  if (pct >= 50) return 'bg-chart-1/5 text-ink-2';
  return 'bg-gold-wash text-gold-ink';
}

/** Độ phủ bảng giá — khu vực × mùa: % NCC trong khu vực có bảng Đã duyệt cho mùa. */
export function CoverageHeatTable({ regions, seasons, cells, highlightSeasonId }: CoverageHeatTableProps) {
  const cell = (regionId: string, seasonId: string) =>
    cells.find((c) => c.regionId === regionId && c.seasonId === seasonId);
  return (
    <div className="overflow-x-auto">
      <table className="data-table w-full border-collapse">
        <caption className="sr-only">Độ phủ bảng giá theo khu vực và mùa</caption>
        <thead>
          <tr>
            <th scope="col" className="px-2 text-left">
              Khu vực
            </th>
            {seasons.map((s) => (
              <th
                key={s.id}
                scope="col"
                className={`h-auto px-2 py-1.5 text-center whitespace-normal ${s.id === highlightSeasonId ? 'text-primary-ink' : ''}`}
              >
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regions.map((r) => (
            <tr key={r.id} className="hover:bg-transparent">
              <th
                scope="row"
                className="h-8 border-b border-rule bg-transparent px-2 text-left font-normal tracking-normal whitespace-nowrap text-ink normal-case"
              >
                {r.name}
              </th>
              {seasons.map((s) => {
                const c = cell(r.id, s.id);
                if (!c || c.suppliersTotal === 0) {
                  return (
                    <td key={s.id} className="px-2 text-center text-ink-3">
                      —
                    </td>
                  );
                }
                return (
                  <td key={s.id} className={`num px-2 text-center ${tone(c.pct)}`}>
                    <span
                      className="inline-flex items-center gap-1"
                      title={`${c.suppliersApproved}/${c.suppliersTotal} NCC có bảng Đã duyệt`}
                    >
                      {c.pct >= 100 && <Check aria-hidden className="size-3.5" />}
                      {c.pct < 50 && <TriangleAlert aria-hidden className="size-3.5" />}
                      {formatPercent(c.pct, 0)}
                      <span className="sr-only">
                        ({c.suppliersApproved}/{c.suppliersTotal} NCC)
                      </span>
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
