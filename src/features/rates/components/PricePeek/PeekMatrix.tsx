import { ArrowDown, ArrowUp } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Id, ServiceType } from '@/types/common';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import type { PeekCell, PeekMatrix as Matrix } from '../../utils/price-peek';

interface PeekMatrixProps {
  matrix: Matrix;
  segments: MarketSegment[];
  serviceType: ServiceType;
  focusItemId?: Id;
  focusSegmentId?: Id;
  previousSeasonName?: string;
}

/** Ma trận giá mùa áp dụng (chỉ đọc, gọn): hàng = mục dịch vụ, cột = phân khúc, + PT đơn/FOC/km. */
export function PeekMatrix({
  matrix,
  segments,
  serviceType,
  focusItemId,
  focusSegmentId,
  previousSeasonName,
}: PeekMatrixProps) {
  const cols = segments.filter((s) => matrix.rows.some((r) => r.cells[s.id]));
  const refSeg = focusSegmentId && cols.some((c) => c.id === focusSegmentId) ? focusSegmentId : cols[0]?.id;
  const extra = serviceType === 'hotel' ? 'PT đơn' : serviceType === 'vehicle' ? 'Km PS' : null;
  const showFoc = serviceType === 'hotel' || serviceType === 'restaurant' || serviceType === 'attraction';
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <table className="data-table w-full table-fixed border-collapse" data-density="dense">
        <caption className="sr-only">
          Ma trận giá NET mùa áp dụng{previousSeasonName ? `, so với ${previousSeasonName}` : ''}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-32 px-2 text-left">
              Dịch vụ
            </th>
            {cols.map((s) => (
              <th
                key={s.id}
                scope="col"
                className={cn(
                  'px-2 py-1 text-right leading-tight whitespace-normal',
                  s.id === focusSegmentId && 'text-primary-ink',
                )}
              >
                {s.name}
              </th>
            ))}
            {extra && (
              <th scope="col" className="w-20 px-2 text-right">
                {extra}
              </th>
            )}
            {showFoc && (
              <th scope="col" className="w-14 px-2 text-right">
                FOC
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {matrix.rows.map((r) => {
            const ref = refSeg ? r.cells[refSeg]?.entry : undefined;
            const extraValue = serviceType === 'hotel' ? ref?.singleSupplement : ref?.extraKmPrice;
            return (
              <tr key={r.serviceItemId} data-state={r.serviceItemId === focusItemId ? 'selected' : undefined}>
                <td className="px-2 font-medium text-ink">{r.serviceName}</td>
                {cols.map((s) => (
                  <td
                    key={s.id}
                    className={cn('px-2 text-right', s.id === focusSegmentId && 'bg-primary-wash')}
                  >
                    <PeekPrice cell={r.cells[s.id]} />
                  </td>
                ))}
                {extra && (
                  <td className="px-2 text-right">
                    <MoneyText value={extraValue} currency={ref?.currency ?? 'VND'} hideSymbol />
                  </td>
                )}
                {showFoc && (
                  <td className="px-2 text-right text-ink-2">
                    {formatFocPolicy(ref?.focPolicy, serviceType) || '—'}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PeekPrice({ cell }: { cell?: PeekCell }) {
  if (!cell) return <span className="text-ink-3">—</span>;
  const d = cell.deltaPct;
  return (
    <span className="inline-flex flex-col items-end py-0.5">
      <MoneyText
        value={cell.entry.net}
        currency={cell.entry.currency}
        hideSymbol
        className="font-semibold text-ink"
      />
      {d !== null && d !== 0 && (
        <span
          className={cn(
            'inline-flex items-center gap-0.5 text-caption',
            d > 0 ? 'text-gold-ink' : 'text-success',
          )}
          title={`Mùa trước ${formatNumber(cell.previousNet ?? 0)}`}
        >
          {d > 0 ? <ArrowUp aria-hidden className="size-3" /> : <ArrowDown aria-hidden className="size-3" />}
          <span className="sr-only">{d > 0 ? 'tăng' : 'giảm'}</span>
          {formatNumber(Math.abs(d), 1)}%
        </span>
      )}
    </span>
  );
}
