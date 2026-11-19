import { MoneyText } from '@/components/common/MoneyText';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { OptionCode, Quotation } from '../../services/quotation.types';
import type { DiffCell, OptionDiff } from '../../utils/option-diff';
import type { OptionTotals } from '../../utils/pricing.types';
import { itemNames, SERVICE_ICONS } from '../itinerary/item-meta';
import { DiffTotals } from './DiffTotals';

interface OptionDiffTableProps {
  quote: Quotation;
  diff: OptionDiff;
  options: OptionTotals[];
  showSame: boolean;
  floorPct: number | null;
  /** Đầu cột theo phương án (tên, chọn, xoá). */
  header: (option: OptionTotals) => React.ReactNode;
}

function Cell({ cell, differs }: { cell: DiffCell | undefined; differs: boolean }) {
  if (!cell?.items.length) return <span className="text-caption text-ink-3">— không có</span>;
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      {cell.items.map((item) => {
        const { primary, secondary } = itemNames(item);
        return (
          <span key={item.id} className="block truncate" title={`${primary} · ${secondary}`}>
            <span className={cn('text-ink', differs && !cell.shared && 'font-semibold')}>{primary}</span>
            <span className="text-caption text-ink-3"> · {secondary}</span>
          </span>
        );
      })}
      <span className="text-caption text-ink-3">
        vốn <MoneyText value={cell.costUsd} currency="USD" hideSymbol /> · bán{' '}
        <MoneyText value={cell.revenueUsd} currency="USD" hideSymbol className="text-ink-2" />
        {cell.shared && ' · giống A'}
      </span>
    </div>
  );
}

/** Bảng so sánh: cột = phương án, dòng = ngày → dịch vụ; ô khác A tô nhẹ; cuối bảng là tổng. */
export function OptionDiffTable({ quote, diff, options, showSame, floorPct, header }: OptionDiffTableProps) {
  const byCode = new Map(options.map((o) => [o.code, o]));
  const codes = diff.codes.filter((c) => byCode.has(c));
  const days = diff.days
    .map((d) => ({ ...d, rows: d.rows.filter((r) => showSame || r.differs) }))
    .filter((d) => d.rows.length > 0);
  const sel = (code: OptionCode) => code === quote.selectedOption && 'bg-primary-wash/60';

  return (
    <div className="overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="w-full min-w-[34rem] table-fixed border-collapse text-table">
        <caption className="sr-only">So sánh phương án theo ngày và dịch vụ, đơn vị US$</caption>
        <colgroup>
          <col className="w-36" />
          {codes.map((c) => (
            <col key={c} />
          ))}
        </colgroup>
        <thead className="border-b border-rule-strong bg-sheet-2">
          <tr>
            <th scope="col" className="px-3 py-2 text-left text-label tracking-[0.06em] text-ink-3">
              Ngày / dịch vụ
            </th>
            {codes.map((c) => (
              <th key={c} scope="col" className={cn('px-3 py-2 text-left align-top font-normal', sel(c))}>
                {header(byCode.get(c) as OptionTotals)}
              </th>
            ))}
          </tr>
        </thead>
        {days.length === 0 ? (
          <tbody>
            <tr>
              <td colSpan={codes.length + 1} className="px-3 py-6 text-center text-caption text-ink-3">
                Các phương án đang giống hệt nhau. Dùng “Đổi” trên một dòng lịch trình → “Thêm làm phương án”.
              </td>
            </tr>
          </tbody>
        ) : (
          days.map((d) => {
            const day = quote.itinerary.find((x) => x.dayNo === d.dayNo);
            return (
              <tbody key={d.dayNo} className="border-b border-rule">
                <tr className="bg-sheet-2/60">
                  <th
                    scope="rowgroup"
                    colSpan={codes.length + 1}
                    className="px-3 py-1.5 text-left font-serif text-body font-semibold text-ink"
                  >
                    Ngày {d.dayNo}
                    {day?.title ? ` · ${day.title}` : ''}
                  </th>
                </tr>
                {d.rows.map((r) => {
                  const Icon = SERVICE_ICONS[r.serviceType];
                  const base = r.cells.A?.items.map((i) => i.id).join('|');
                  return (
                    <tr key={r.key} className="border-t border-rule align-top">
                      <th scope="row" className="px-3 py-2 text-left font-normal text-ink-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon aria-hidden className="size-4 text-ink-3" strokeWidth={1.5} />
                          {SERVICE_TYPE_LABELS[r.serviceType]}
                        </span>
                        {r.differs && (
                          <span className="ml-1.5 rounded-xs border border-gold-line px-1 text-caption text-gold-ink">
                            khác
                          </span>
                        )}
                      </th>
                      {codes.map((c) => {
                        const cell = r.cells[c];
                        const changed = r.differs && cell?.items.map((i) => i.id).join('|') !== base;
                        return (
                          <td key={c} className={cn('px-3 py-2', sel(c), changed && 'bg-gold-wash/60')}>
                            <Cell cell={cell} differs={r.differs} />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            );
          })
        )}
        <DiffTotals codes={codes} options={byCode} floorPct={floorPct} selected={quote.selectedOption} />
      </table>
    </div>
  );
}
