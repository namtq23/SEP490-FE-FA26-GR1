import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatAmount, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Currency } from '@/types/common';
import type { EffectiveAdjustment, EffectiveRate } from '../services/rate-effective.api';

const KIND: Record<EffectiveAdjustment['kind'], string> = {
  SURCHARGE: 'Phụ thu',
  DISCOUNT: 'Giảm giá',
  FOC: 'FOC',
};

/** "+15%", "−5%", "+10 USD": mức của quy tắc theo cách Sale đọc. */
function valueText(a: EffectiveAdjustment, currency: string): string {
  if (a.valueAmount === null || !a.valueMode) return '';
  const sign = a.valueAmount > 0 ? '+' : a.valueAmount < 0 ? '−' : '';
  const abs = Math.abs(a.valueAmount);
  return a.valueMode === 'PERCENT' ? `${sign}${abs}%` : `${sign}${abs} ${currency}`;
}

const signed = (n: number, currency: Currency) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatAmount(Math.abs(n), currency)}`;

/** Ô "Giá thực": số sau quy tắc + chênh so với NET; bấm để xem từng quy tắc đã áp. */
export function EffectivePrice({ rate, loading }: { rate?: EffectiveRate; loading: boolean }) {
  if (!rate) return <span className="text-ink-3">{loading ? '…' : '—'}</span>;
  const currency = rate.currency as Currency;
  const delta = rate.adjustmentTotal;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex flex-col items-end rounded-sm px-1 hover:bg-primary-wash"
          aria-label={`Giá thực ${formatAmount(rate.effective, currency)} ${rate.currency}, xem chi tiết quy tắc`}
        >
          <span className="num font-semibold text-ink">{formatAmount(rate.effective, currency)}</span>
          {Math.abs(delta) >= 0.005 && (
            <span className={cn('num text-caption', delta < 0 ? 'text-success' : 'text-warning')}>
              {signed(delta, currency)}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 text-table" align="end">
        <p className="font-semibold text-ink">
          Giá thực {formatAmount(rate.effective, currency)} {rate.currency}
        </p>
        <p className="text-caption text-ink-3">
          NET {formatAmount(rate.net, currency)}{' '}
          {delta === 0 ? '(không có quy tắc nào áp)' : `${signed(delta, currency)} sau quy tắc`}
        </p>
        {rate.adjustments.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1.5">
            {rate.adjustments.map((a) => (
              <li key={a.ruleId} className="flex flex-col">
                <span className="flex justify-between gap-2">
                  <span>
                    <span className="text-ink-3">{KIND[a.kind]} · </span>
                    {a.ruleName}
                    {valueText(a, rate.currency) && (
                      <span className="text-ink-3"> ({valueText(a, rate.currency)})</span>
                    )}
                  </span>
                  {a.unitDelta !== null && (
                    <span className="num shrink-0">{signed(a.unitDelta, currency)}</span>
                  )}
                </span>
                {a.serviceDates.length > 0 && (
                  <span className="text-caption text-ink-3">
                    Đêm trúng: {a.serviceDates.map((d) => formatDate(d)).join(', ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {rate.warnings.map((w) => (
          <p key={w} className="text-warning mt-2 text-caption">
            {w}
          </p>
        ))}
      </PopoverContent>
    </Popover>
  );
}
