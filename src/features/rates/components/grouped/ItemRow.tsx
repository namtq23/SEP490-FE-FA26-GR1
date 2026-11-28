import type { KeyboardEvent } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDateRange, formatDayMonth } from '@/lib/format';
import { cn } from '@/lib/utils';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import type { RateEntry } from '../../services/rate.types';
import type { GroupedItem } from '../../utils/rate-grouping';
import { extraColumns, extraValueOf, type GroupedContext } from './grouped-types';
import { PickBox } from './PickBox';
import { PriceButton } from './PriceButton';

interface ItemRowProps {
  item: GroupedItem;
  supplierName: string;
  ctx: GroupedContext;
  rowKey: string;
  active: boolean;
  onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => void;
  onFocus: () => void;
}

/** Gọn để vừa bảng: chỉ "Sắp áp dụng" ghi ngày bắt đầu; khoảng hiệu lực đầy đủ ở tooltip và Xem nhanh. */
function validitySuffix(e: RateEntry) {
  return e.validity === 'upcoming' ? `từ ${formatDayMonth(e.validFrom)}` : undefined;
}

/** Dòng mục dịch vụ (mở rộng tại chỗ): NET từng phân khúc, PT đơn/km, FOC, hiệu lực theo ngày dùng. */
export function ItemRow({ item, supplierName, ctx, rowKey, active, onKeyDown, onFocus }: ItemRowProps) {
  const p = item.primary;
  const checked = ctx.picked.some((i) => i.serviceItemId === item.serviceItemId);
  const cols = extraColumns(ctx.type);
  const extraValue = extraValueOf(p);
  return (
    <tr
      data-tree-row={rowKey}
      data-state={checked ? 'selected' : undefined}
      tabIndex={active ? 0 : -1}
      aria-level={2}
      aria-selected={checked}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      className="bg-paper hover:bg-sheet-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=selected]:bg-primary-wash"
    >
      <td className="px-3">
        <span className="flex justify-end">
          <PickBox
            checked={checked}
            full={ctx.picked.length >= ctx.max}
            max={ctx.max}
            label={`Chọn ${supplierName} · ${item.serviceName} để so sánh`}
            onToggle={() => ctx.onToggle(p)}
          />
        </span>
      </td>
      <td className="py-1 pr-3 pl-7" colSpan={2}>
        <span className="inline-flex max-w-72 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-ink">{item.serviceName}</span>
          <span className="font-mono text-caption text-ink-3">{item.serviceCode}</span>
        </span>
      </td>
      <td className="px-3 whitespace-nowrap" title={`Hiệu lực ${formatDateRange(p.validFrom, p.validTo)}`}>
        <StatusBadge entity="rate" status={p.validity} suffix={validitySuffix(p)} />
      </td>
      {ctx.segments.map((s) => {
        const e = item.bySegment[s.id];
        return (
          <td key={s.id} className="px-2 text-right">
            {e ? (
              <PriceButton
                entry={e}
                exchangeRate={ctx.exchangeRate}
                muted={e.validity !== 'valid'}
                label={`Xem nhanh ${supplierName} · ${item.serviceName} · ${s.name}`}
                onClick={() =>
                  ctx.onPeek({
                    supplierId: e.supplierId,
                    serviceItemId: e.serviceItemId,
                    segmentId: s.id,
                    useDate: ctx.useDate,
                  })
                }
              />
            ) : (
              <span className="text-ink-3">—</span>
            )}
          </td>
        );
      })}
      {cols.extra && (
        <td className={cn('px-3 text-right', extraValue == null && 'text-ink-3')}>
          {extraValue == null ? '—' : <MoneyText value={extraValue} currency={p.currency} hideSymbol />}
        </td>
      )}
      {cols.foc && (
        <td className={cn('px-3 text-right', !p.focPolicy && 'text-ink-3')}>
          {formatFocPolicy(p.focPolicy, p.serviceType) || '—'}
        </td>
      )}
    </tr>
  );
}
