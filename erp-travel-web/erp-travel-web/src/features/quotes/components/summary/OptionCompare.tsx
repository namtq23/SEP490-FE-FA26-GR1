import { Check, TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { cn } from '@/lib/utils';
import type { OptionCode } from '../../services/quotation.types';
import { formatMarginPct } from '../../utils/margin-format';
import type { OptionTotals } from '../../utils/pricing.types';

interface OptionCompareProps {
  options: OptionTotals[];
  selected: OptionCode;
  /** Tên phương án (Sale đặt, hoặc NCC khác biệt đầu tiên), vd B → "4★ trung tâm". */
  labels: Map<OptionCode, string>;
  floorPct: number | null;
  editable: boolean;
  onSelect: (code: OptionCode) => void;
}

/** Bảng so sánh phương án: cột A/B/C × Giá bán/pax · Lãi gộp % · Tổng vốn; cột đang chọn có dấu tích. */
export function OptionCompare({
  options,
  selected,
  labels,
  floorPct,
  editable,
  onSelect,
}: OptionCompareProps) {
  if (options.length < 2) return null;
  const cell = (code: OptionCode) => cn('px-2 py-1.5 text-right', code === selected && 'bg-primary-wash');

  return (
    <section aria-labelledby="compare-title" className="flex flex-col gap-2">
      <h3 id="compare-title" className="font-sans text-label tracking-[0.06em] text-ink-3 uppercase">
        So sánh phương án
      </h3>
      <table className="w-full border-collapse overflow-hidden rounded-md border border-rule text-table">
        <thead>
          <tr className="border-b border-rule bg-sheet-2">
            <th scope="col">
              <span className="sr-only">Chỉ số</span>
            </th>
            {options.map((o) => {
              const isSel = o.code === selected;
              const label = `${o.code}${labels.get(o.code) ? ` · ${labels.get(o.code)}` : ''}`;
              return (
                <th
                  key={o.code}
                  scope="col"
                  className={cn('px-2 py-1.5 text-right font-semibold', isSel && 'bg-primary-wash')}
                >
                  <button
                    type="button"
                    disabled={!editable || isSel || !o.complete}
                    onClick={() => onSelect(o.code)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm text-caption focus-visible:outline-2 focus-visible:outline-ring',
                      isSel
                        ? 'text-primary-ink'
                        : 'text-ink-2 enabled:hover:text-ink enabled:hover:underline',
                    )}
                    aria-label={isSel ? `Phương án ${label} — đang chọn` : `Chọn phương án ${label} vào tổng`}
                    title={o.complete ? undefined : `Thiếu khách sạn ở Ngày ${o.missingDays.join(', ')}`}
                  >
                    {isSel && <Check aria-hidden className="size-3.5" />}
                    {!o.complete && <TriangleAlert aria-hidden className="size-3.5 text-gold" />}
                    {label}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-rule">
            <th scope="row" className="px-2 py-1.5 text-left font-normal whitespace-nowrap text-ink-2">
              Giá bán/pax
            </th>
            {options.map((o) => (
              <td key={o.code} className={cn(cell(o.code), 'font-semibold')}>
                <MoneyText value={o.pricePerPaxUsd} currency="USD" hideSymbol />
              </td>
            ))}
          </tr>
          <tr className="border-b border-rule">
            <th scope="row" className="px-2 py-1.5 text-left font-normal whitespace-nowrap text-ink-2">
              Lãi gộp
            </th>
            {options.map((o) => {
              const below = floorPct !== null && o.totalRevenueUsd > 0 && o.marginPct < floorPct;
              return (
                <td key={o.code} className={cn(cell(o.code), below && 'text-gold-ink')}>
                  <span className="num inline-flex items-center gap-1">
                    {below && <TriangleAlert aria-label="dưới sàn" className="size-3.5 text-gold" />}
                    {formatMarginPct(o.marginPct, floorPct)}
                  </span>
                </td>
              );
            })}
          </tr>
          <tr>
            <th scope="row" className="px-2 py-1.5 text-left font-normal whitespace-nowrap text-ink-2">
              Tổng vốn
            </th>
            {options.map((o) => (
              <td key={o.code} className={cell(o.code)}>
                <MoneyText value={o.totalCostUsd} currency="USD" hideSymbol />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="text-caption text-ink-3">
        Bấm A/B trên dòng có nhiều phương án, hoặc mở tab “So sánh phương án” để xem từng dòng khác nhau.
      </p>
    </section>
  );
}
