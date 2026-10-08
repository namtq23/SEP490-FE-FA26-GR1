import { Check } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { cn } from '@/lib/utils';
import type { BoardCell as Cell } from '../../utils/compare-board';

/** Ô bảng so sánh: tiền (MoneyText + ≈USD) hoặc chữ; ô tốt nhất in đậm + dấu tích. */
export function BoardCellView({ cell, best }: { cell: Cell; best: boolean }) {
  return (
    <span className={cn('inline-flex flex-col items-end', best ? 'font-semibold text-ink' : 'text-ink-2')}>
      <span className="inline-flex items-center gap-1">
        {best && <Check aria-label="Tốt nhất" className="size-3.5 shrink-0 text-primary" />}
        {cell.money ? (
          <MoneyText
            value={cell.money.value}
            currency={cell.money.currency}
            className={best ? 'font-semibold' : undefined}
          />
        ) : (
          <span className={cn(cell.text === '—' && 'text-ink-3')}>{cell.text}</span>
        )}
      </span>
      {cell.usd !== undefined && (
        <MoneyText value={cell.usd} currency="USD" className="text-caption font-normal text-ink-3" />
      )}
      {cell.sub && <span className="text-caption font-normal text-ink-3">{cell.sub}</span>}
    </span>
  );
}
