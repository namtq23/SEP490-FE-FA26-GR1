import { TriangleAlert } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatMoney, formatPercent } from '@/lib/format';
import type { OptionCode } from '../../services/quotation.types';
import type { QuotationTotals } from '../../utils/pricing.types';
import { formatMarginPct } from '../../utils/margin-format';
import { cn } from '@/lib/utils';

interface StatementCardProps {
  totals: QuotationTotals;
  option: OptionCode;
  optionName?: string;
  pax: number;
  groupFoc: number;
  exchangeRate: number;
  floorPct: number | null;
  floorGapPerPaxUsd: number | null;
  compact?: boolean;
}

/** Đơn vị tiền trên nền màu chính dùng on-primary (ink-3 mặc định của MoneyText không đủ tương phản). */
const ON_PRIMARY = 'text-on-primary';

/**
 * Thẻ giá/pax (statement-card): nền màu chính, số serif lớn on-primary, lãi gộp USD + %, phương án đang chọn.
 * Dưới sàn: dải gold-wash dính đáy thẻ "Lãi gộp 11,9% — dưới sàn 12%" + "cần +0,46 US$/pax để đạt sàn".
 */
export function StatementCard({
  totals: t,
  option,
  optionName,
  pax,
  groupFoc,
  exchangeRate,
  floorPct,
  floorGapPerPaxUsd,
  compact = false,
}: StatementCardProps) {
  return (
    <section
      id="statement-card"
      tabIndex={-1}
      className={cn(
        'overflow-hidden rounded-lg outline-none',
        compact && 'border border-rule-strong bg-sheet-2',
      )}
      aria-live="polite"
    >
      <div className={cn('px-4 pt-3.5 pb-3', compact ? 'text-ink' : 'bg-primary text-on-primary')}>
        <div className="flex items-center justify-between gap-2">
          <h2
            className={cn('font-sans text-label tracking-[0.06em] uppercase', !compact && 'text-on-primary')}
          >
            Giá bán / pax
          </h2>
          <span
            className="max-w-40 truncate rounded-sm border border-on-primary/50 px-1.5 text-caption"
            title={optionName}
          >
            Phương án {option}
            {optionName ? ` · ${optionName}` : ''}
          </span>
        </div>
        <p className={cn('mt-1.5 font-serif', compact ? 'text-[28px]' : 'text-figure')}>
          <MoneyText
            value={t.pricePerPaxUsd}
            currency="USD"
            unit="/pax"
            className={compact ? 'text-ink' : ON_PRIMARY}
            unitClassName={cn('ml-1.5 font-sans text-[0.45em]', compact ? 'text-ink' : ON_PRIMARY)}
          />
        </p>
        <p className="mt-1 text-caption">
          ≈{' '}
          <MoneyText
            value={t.pricePerPaxUsd * exchangeRate}
            currency="VND"
            className={compact ? 'text-ink' : ON_PRIMARY}
            unitClassName={compact ? 'text-ink' : ON_PRIMARY}
          />{' '}
          · {pax} khách trả tiền
          {groupFoc > 0 ? `, ${groupFoc} FOC` : ''}
        </p>
        <div
          className={cn(
            'mt-3 flex items-center justify-between gap-2 border-t pt-2.5 text-body',
            compact ? 'border-rule-strong' : 'border-on-primary/30',
          )}
        >
          <span>Lãi gộp</span>
          <span className="font-semibold">
            <MoneyText
              value={t.grossMarginUsd}
              currency="USD"
              className={compact ? 'text-ink' : ON_PRIMARY}
              unitClassName={compact ? 'text-ink' : ON_PRIMARY}
            />{' '}
            · <span className="num">{formatMarginPct(t.marginPct, floorPct)}</span>
          </span>
        </div>
      </div>
      {floorGapPerPaxUsd !== null && floorPct !== null && (
        <div className="flex gap-2 bg-gold-wash px-4 py-2.5 text-gold-ink" role="status">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-gold" strokeWidth={1.75} />
          <div>
            <p className="text-body font-semibold">
              Lãi gộp {formatMarginPct(t.marginPct, floorPct)} — dưới sàn {formatPercent(floorPct, 0)}
            </p>
            <p className="text-caption">cần +{formatMoney(floorGapPerPaxUsd, 'USD')}/pax để đạt sàn</p>
          </div>
        </div>
      )}
    </section>
  );
}
