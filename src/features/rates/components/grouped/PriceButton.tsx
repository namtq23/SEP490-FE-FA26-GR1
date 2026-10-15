import { MoneyText } from '@/components/common/MoneyText';
import { cn } from '@/lib/utils';
import type { RateEntry } from '../../services/rate.types';
import { approxOther } from '../../utils/rate-compare';

interface PriceButtonProps {
  entry: RateEntry;
  exchangeRate: number;
  /** "từ" trước giá (dòng NCC). */
  from?: boolean;
  /** Giá không áp dụng vào ngày dùng → chữ mờ. */
  muted?: boolean;
  label: string;
  onClick: () => void;
}

/** Ô giá bấm được → xem nhanh. NET (đơn vị ở tiêu đề) + ≈USD/VND dòng phụ. */
export function PriceButton({ entry, exchangeRate, from, muted, label, onClick }: PriceButtonProps) {
  const other = approxOther(entry.net, entry.currency, exchangeRate);
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      onClick={onClick}
      className="ml-auto flex flex-col items-end rounded-sm px-1 py-0.5 hover:bg-primary-wash focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="inline-flex items-baseline gap-1">
        {from && <span className="text-caption text-ink-3">từ</span>}
        <MoneyText
          value={entry.net}
          currency={entry.currency}
          hideSymbol
          className={cn('font-semibold', muted ? 'text-ink-3' : 'text-ink')}
        />
      </span>
      <MoneyText
        value={other.value}
        currency={other.currency}
        className="text-caption text-ink-3"
        unitClassName="text-ink-3"
      />
    </button>
  );
}
