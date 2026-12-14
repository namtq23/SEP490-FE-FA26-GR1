import { clsx } from 'clsx';
import { CircleX } from 'lucide-react';
import { Fragment } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { formatAmount } from '@/lib/format';
import type { Currency } from '@/types/common';
import type { DiffRow } from '../../utils/sheet-diff';

interface DiffTableProps {
  rows: { row: DiffRow; index: number }[];
  currency: Currency;
  serviceLabel: string;
  readOnly?: boolean;
  oldLabel?: string;
  newLabel?: string;
  selected: Set<number>;
  applicable: Set<number>;
  onToggle: (index: number, on: boolean) => void;
  onToggleAll: (on: boolean) => void;
}

const money = (v: number | null, currency: Currency) => (v === null ? null : formatAmount(v, currency));

/** Bảng diff: Dòng · dịch vụ · phân khúc · Cũ (gạch, nền danger-wash) · Mới (nền success-wash) · Áp dụng. */
export function DiffTable(p: DiffTableProps) {
  const allOn = p.applicable.size > 0 && [...p.applicable].every((i) => p.selected.has(i));
  if (p.rows.length === 0)
    return <p className="px-6 py-10 text-center text-caption text-ink-3">Không có thay đổi nào.</p>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <table className="data-table w-full border-collapse">
        <thead className="sticky top-0 z-10">
          <tr>
            <th className="w-16 px-3 text-left">Dòng</th>
            <th className="px-3 text-left">{p.serviceLabel}</th>
            <th className="px-3 text-left">Phân khúc</th>
            <th className="px-3 text-right">{p.oldLabel ?? 'Cũ'}</th>
            <th className="px-3 text-right">{p.newLabel ?? 'Mới'}</th>
            {!p.readOnly && (
              <th className="w-20 px-3 text-center">
                <span className="flex flex-col items-center gap-1">
                  Áp dụng
                  <Checkbox
                    aria-label="Chọn tất cả dòng áp dụng được"
                    checked={allOn}
                    onCheckedChange={(v) => p.onToggleAll(!!v)}
                  />
                </span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {p.rows.map(({ row, index }) => {
            const error = row.status === 'error';
            const changed = row.status === 'changed';
            return (
              <Fragment key={index}>
                <tr className={clsx(error && 'bg-danger-wash shadow-[inset_3px_0_0_var(--danger)]')}>
                  <td className="px-3 tabular-nums">{row.rowNumber}</td>
                  <td className={clsx('px-3', error ? 'font-semibold text-ink' : 'text-ink')}>
                    {row.serviceLabel}
                  </td>
                  <td className="px-3 text-ink-2">{row.segmentLabel}</td>
                  <td className={clsx('num px-3', changed && 'bg-danger-wash text-ink-3')}>
                    <span className={clsx(changed && row.oldNet !== row.newNet && 'line-through')}>
                      {money(row.oldNet, p.currency) ?? (
                        <span className="text-ink-3 italic">{error ? '—' : 'Chưa có giá'}</span>
                      )}
                    </span>
                    {row.oldMeta && (
                      <div className="text-caption font-normal text-ink-3">{row.oldMeta}</div>
                    )}
                  </td>
                  <td
                    className={clsx(
                      'num px-3',
                      (changed || row.status === 'new') && 'bg-success-wash font-semibold text-ink',
                    )}
                  >
                    {money(row.newNet, p.currency) ?? '—'}
                    {row.status === 'new' && (
                      <span className="ml-2 text-caption font-medium text-success">Mới</span>
                    )}
                    {row.newMeta && (
                      <div className="text-caption font-normal text-ink-2">{row.newMeta}</div>
                    )}
                  </td>
                  {!p.readOnly && (
                    <td className="px-3 text-center">
                      <Checkbox
                        aria-label={`Áp dụng dòng ${row.rowNumber}`}
                        disabled={!p.applicable.has(index)}
                        checked={p.applicable.has(index) && p.selected.has(index)}
                        onCheckedChange={(v) => p.onToggle(index, !!v)}
                      />
                    </td>
                  )}
                </tr>
                {error && row.error && (
                  <tr className="bg-danger-wash shadow-[inset_3px_0_0_var(--danger)]">
                    <td colSpan={p.readOnly ? 5 : 6} className="px-3 pb-2 text-caption text-danger">
                      <span className="inline-flex items-center gap-1.5">
                        <CircleX aria-hidden className="size-3.5" />
                        {row.error} — dòng này không áp được.
                      </span>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
