import { clsx } from 'clsx';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Id } from '@/types/common';
import type { RateEntry } from '../services/rate.types';
import { buildCompareRows } from '../utils/rate-compare';

interface RateCompareTableProps {
  entries: RateEntry[];
  segmentName: (id: Id) => string;
  starTierName: (id?: Id) => string;
  exchangeRate: number;
  onRemove?: (cellId: Id) => void;
}

/** Bảng so sánh cạnh nhau: cột = mục (≤3), dòng = thuộc tính; ô rẻ nhất mỗi dòng in đậm + dấu tích. */
export function RateCompareTable(p: RateCompareTableProps) {
  const rows = buildCompareRows(p.entries, p);
  return (
    <div className="overflow-x-auto">
      <table className="data-table w-full border-collapse">
        <thead>
          <tr>
            <th className="w-48 px-3 text-left">Thuộc tính</th>
            {p.entries.map((e) => (
              <th key={e.cellId} className="px-3 text-right">
                <span className="inline-flex items-center gap-1">
                  {e.supplierName}
                  {p.onRemove && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Bỏ ${e.supplierName} khỏi so sánh`}
                      onClick={() => p.onRemove?.(e.cellId)}
                    >
                      <X />
                    </Button>
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="px-3 whitespace-nowrap text-ink-2">{r.label}</td>
              {r.cells.map((c, i) => {
                const best = r.cheapest.includes(i);
                return (
                  <td key={i} className={clsx('num px-3', best ? 'font-semibold text-ink' : 'text-ink-2')}>
                    {best && <Check aria-label="Rẻ nhất" className="mr-1 inline size-3.5 text-primary" />}
                    {c.text}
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
