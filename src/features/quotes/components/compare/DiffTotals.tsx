import { Check, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { cn } from '@/lib/utils';
import type { OptionCode } from '../../services/quotation.types';
import { formatMarginPct } from '../../utils/margin-format';
import { bestOptions } from '../../utils/option-diff';
import type { OptionTotals } from '../../utils/pricing.types';

interface DiffTotalsProps {
  codes: OptionCode[];
  options: Map<OptionCode, OptionTotals>;
  floorPct: number | null;
  selected: OptionCode;
}

/** Chân bảng so sánh: tổng vốn, doanh thu, lãi gộp %, giá bán/pax, PT đơn/pax; đánh dấu tốt nhất. */
export function DiffTotals({ codes, options, floorPct, selected }: DiffTotalsProps) {
  const list = codes.map((c) => options.get(c) as OptionTotals);
  const best = bestOptions(list);
  const row = (label: string, render: (o: OptionTotals) => ReactNode, strong = false) => (
    <tr className="border-t border-rule">
      <th scope="row" className="px-3 py-1.5 text-left font-normal text-ink-2">
        {label}
      </th>
      {list.map((o) => (
        <td
          key={o.code}
          className={cn(
            'px-3 py-1.5 text-right',
            strong && 'font-semibold',
            o.code === selected && 'bg-primary-wash/60',
          )}
        >
          {render(o)}
        </td>
      ))}
    </tr>
  );
  const mark = (on: boolean, text: string) =>
    on ? (
      <span className="mr-1.5 inline-flex items-center gap-0.5 text-caption font-semibold text-success">
        <Check aria-hidden className="size-3.5" />
        {text}
      </span>
    ) : null;

  return (
    <tfoot className="border-t-2 border-double border-rule-strong">
      {row('Tổng vốn', (o) => (
        <MoneyText value={o.totalCostUsd} currency="USD" hideSymbol />
      ))}
      {row('Doanh thu', (o) => (
        <MoneyText value={o.totalRevenueUsd} currency="USD" hideSymbol />
      ))}
      {row('Lãi gộp %', (o) => {
        const below = floorPct !== null && o.totalRevenueUsd > 0 && o.marginPct < floorPct;
        return (
          <>
            {mark(best.margin === o.code, 'Lãi cao nhất')}
            <span className={cn('num inline-flex items-center gap-1', below && 'text-gold-ink')}>
              {below && <TriangleAlert aria-label="dưới sàn" className="size-3.5 text-gold" />}
              {formatMarginPct(o.marginPct, floorPct)}
            </span>
          </>
        );
      })}
      {row(
        'Giá bán / pax',
        (o) => (
          <>
            {mark(best.price === o.code, 'Giá thấp nhất')}
            <MoneyText value={o.pricePerPaxUsd} currency="USD" className="font-serif text-section" />
          </>
        ),
        true,
      )}
      {row('Phụ thu phòng đơn / pax', (o) => (
        <MoneyText value={o.singleSupplementPerPaxUsd} currency="USD" hideSymbol />
      ))}
    </tfoot>
  );
}
