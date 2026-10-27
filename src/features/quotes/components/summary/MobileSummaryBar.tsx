import { ChevronUp } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { formatPercent } from '@/lib/format';
import type { OptionCode } from '../../services/quotation.types';
import type { QuotationTotals } from '../../utils/pricing.types';

/** < 1280px: panel tổng thành thanh dưới đáy (giá/pax + lãi %), bấm để mở panel (EXPERIENCE › Responsive). */
export function MobileSummaryBar({ totals, option }: { totals: QuotationTotals; option: OptionCode }) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-rule-strong bg-sheet px-page-x py-2 lg:left-[var(--size-sidebar-collapsed)]"
      aria-live="polite"
    >
      <p className="text-caption text-ink-3">
        Giá bán / pax · Phương án {option}
        <span className="ml-2 font-serif text-section">
          <MoneyText value={totals.pricePerPaxUsd} currency="USD" className="text-ink" />
        </span>
      </p>
      <p className="text-caption text-ink-3">
        Lãi gộp{' '}
        <span className="num text-body font-semibold text-ink">{formatPercent(totals.marginPct)}</span>
      </p>
      <Button
        variant="outline"
        size="sm"
        className="ml-auto"
        onClick={() => document.getElementById('summary-panel')?.scrollIntoView({ behavior: 'smooth' })}
      >
        <ChevronUp aria-hidden /> Xem tổng
      </Button>
    </div>
  );
}
