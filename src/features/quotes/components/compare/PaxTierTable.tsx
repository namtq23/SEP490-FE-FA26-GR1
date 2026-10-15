import { Info, TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { OptionCode } from '../../services/quotation.types';
import { formatMarginPct } from '../../utils/margin-format';
import { tierLabel, type TierRow } from '../../utils/pax-tiers';
import { optionTitle } from '../../utils/tour-options';

interface PaxTierTableProps {
  rows: TierRow[] | undefined;
  names: Map<OptionCode, string>;
  floorPct: number | null;
  selected: OptionCode;
  pax: number;
  /** Bản gọn cho panel tổng: chỉ giá/pax, không ghi chú. */
  compact?: boolean;
}

/** Bảng bậc số khách × phương án → giá bán/pax và lãi gộp % (cảnh báo dưới sàn từng ô). */
export function PaxTierTable({ rows, names, floorPct, selected, pax, compact }: PaxTierTableProps) {
  if (!rows) {
    return (
      <div className="flex flex-col gap-1.5" aria-busy="true">
        {[0, 1, 2].map((k) => (
          <Skeleton key={k} className="h-7 w-full" />
        ))}
      </div>
    );
  }
  const codes = rows[0]?.cells.map((c) => c.code) ?? [];
  // Gộp ghi chú giống nhau trong một bậc: "Ngày 1, 2, 3: chưa có giá xe 16 chỗ…".
  const notes = rows.flatMap((r) => {
    const groups = new Map<string, { tone: string; message: string; days: number[] }>();
    for (const n of r.notes) {
      const g = groups.get(n.message) ?? { tone: n.tone, message: n.message, days: [] };
      g.days.push(n.dayNo);
      groups.set(n.message, g);
    }
    return [...groups.values()].map((g) => ({ ...g, tier: tierLabel(r.tier) }));
  });
  const pad = compact ? 'px-2 py-1' : 'px-3 py-1.5';

  return (
    <div className="flex flex-col gap-2">
      <table className="w-full border-collapse overflow-hidden rounded-md border border-rule text-table">
        <caption className="sr-only">Giá bán mỗi khách theo bậc số khách và phương án, US$</caption>
        <thead>
          <tr className="border-b border-rule bg-sheet-2">
            <th scope="col" className={cn(pad, 'text-left text-caption font-normal text-ink-3')}>
              {compact ? 'Khách' : 'Bậc khách'}
            </th>
            {codes.map((c) => (
              <th
                key={c}
                scope="col"
                className={cn(
                  pad,
                  'text-right text-caption font-semibold',
                  c === selected && 'bg-primary-wash',
                )}
              >
                {compact ? c : optionTitle(c, names)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const current = pax >= r.tier.min && pax <= r.tier.max;
            return (
              <tr key={`${r.tier.min}-${r.tier.max}`} className="border-b border-rule last:border-b-0">
                <th scope="row" className={cn(pad, 'text-left font-normal whitespace-nowrap text-ink-2')}>
                  <span className={cn(current && 'font-semibold text-ink')}>{tierLabel(r.tier)}</span>
                  {!compact && (
                    <span className="block text-caption text-ink-3">
                      tính {r.paying} + {r.foc} FOC{current ? ' · cỡ đoàn hiện tại' : ''}
                    </span>
                  )}
                  {r.notes.some((n) => n.tone === 'warning') && (
                    <TriangleAlert aria-label="có cờ xe" className="ml-1 inline size-3.5 text-gold" />
                  )}
                </th>
                {r.cells.map((cell) => (
                  <td
                    key={cell.code}
                    className={cn(pad, 'text-right', cell.code === selected && 'bg-primary-wash')}
                  >
                    <MoneyText
                      value={cell.pricePerPaxUsd}
                      currency="USD"
                      hideSymbol
                      className="font-semibold"
                    />
                    {compact ? (
                      cell.belowFloor && (
                        <TriangleAlert
                          aria-label={`dưới sàn — lãi ${formatMarginPct(cell.marginPct, floorPct)}`}
                          className="ml-1 inline size-3 text-gold"
                        />
                      )
                    ) : (
                      <span
                        className={cn(
                          'num ml-1.5 inline-flex items-center gap-0.5 text-caption text-ink-3',
                          cell.belowFloor && 'text-gold-ink',
                        )}
                      >
                        {cell.belowFloor && (
                          <TriangleAlert aria-label="dưới sàn" className="size-3 text-gold" />
                        )}
                        {formatMarginPct(cell.marginPct, floorPct)}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!compact && notes.length > 0 && (
        <ul className="flex flex-col gap-1 text-caption text-ink-2">
          {notes.map((n) => (
            <li key={`${n.tier}-${n.message}`} className="flex items-start gap-1.5">
              {n.tone === 'warning' ? (
                <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0 text-gold" />
              ) : (
                <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ink-3" />
              )}
              <span>
                Bậc {n.tier} · Ngày {[...new Set(n.days)].join(', ')}: {n.message}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
