import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatAmount } from '@/lib/format';
import type { Currency } from '@/types/common';
import type { SheetCompare } from '../../utils/sheet-compare';

interface SheetCompareTableProps {
  compare: SheetCompare;
  currency: Currency;
}

const pct = (v: number | null) => {
  if (v === null) return null;
  const text = `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
  return <span className={v > 0 ? 'text-danger' : v < 0 ? 'text-success' : 'text-ink-3'}>{text}</span>;
};

/** Bảng so sánh nhiều bảng giá cùng NCC: dòng = từng bảng giá, cột = dịch vụ × phân khúc. */
export function SheetCompareTable({ compare, currency }: SheetCompareTableProps) {
  if (compare.columns.length === 0)
    return (
      <p className="px-6 py-10 text-center text-caption text-ink-3">
        Các bảng giá đã chọn chưa có ô giá nào để so sánh.
      </p>
    );
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <table className="data-table w-full border-collapse">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 bg-sheet px-3 text-left">
              Bảng giá
            </th>
            {compare.columns.map((c) => (
              <th key={`${c.serviceItemId}:${c.segmentId}`} scope="col" className="px-3 py-1.5 text-right">
                <span className="block normal-case">{c.serviceLabel}</span>
                <span className="block text-caption font-normal text-ink-3 normal-case">{c.segmentLabel}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {compare.rows.map((row, rowIndex) => (
            <tr key={row.sheetId}>
              <th
                scope="row"
                className="sticky left-0 z-10 bg-sheet px-3 text-left text-table font-normal tracking-normal normal-case text-ink"
              >
                <span className="flex items-center gap-1.5">
                  {row.label}
                  {row.isBaseline && <Badge variant="info">Mốc</Badge>}
                </span>
                <span className="block text-caption text-ink-3">{row.sublabel}</span>
              </th>
              {row.cells.map((cell, colIndex) => {
                const best = compare.cheapest[colIndex]?.includes(rowIndex);
                return (
                  <td
                    key={colIndex}
                    className={clsx('px-3 py-1 text-right num', best && 'font-semibold text-ink')}
                  >
                    {cell.net === null ? (
                      <span className="text-ink-3">—</span>
                    ) : (
                      <span className="inline-flex items-center justify-end gap-1">
                        {best && <Check aria-hidden className="size-3.5 text-success" />}
                        {formatAmount(cell.net, currency)}
                      </span>
                    )}
                    {pct(cell.deltaPct) && <span className="block text-caption">{pct(cell.deltaPct)}</span>}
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
