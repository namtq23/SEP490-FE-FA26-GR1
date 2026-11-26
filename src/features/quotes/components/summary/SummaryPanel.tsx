import type { ReactNode } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatDateTime, formatPercent } from '@/lib/format';
import type { Id } from '@/types/common';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OptionCode, Quotation } from '../../services/quotation.types';
import { formatMarginPct } from '../../utils/margin-format';
import { singleSupplementIncluded } from '../../utils/single-supplement';
import type { TierRow } from '../../utils/pax-tiers';
import type { QuotationCalculation, QuotationTotals, QuoteWarning } from '../../utils/pricing.types';
import { optionNames } from '../../utils/tour-options';
import { PaxTierTable } from '../compare/PaxTierTable';
import { OptionCompare } from './OptionCompare';
import { PreviewBanner } from './PreviewBanner';
import { PreSendChecklist } from './PreSendChecklist';
import { StatementCard } from './StatementCard';

interface SummaryPanelProps {
  quote: Quotation;
  calculation: QuotationCalculation;
  floorPct: number | null;
  ruleNames: Map<Id, string>;
  editable: boolean;
  ownerName: string;
  onSelectOption: (code: OptionCode) => void;
  onToggleRule: (ruleId: Id, enabled: boolean, name: string) => void;
  onJump: (warning: QuoteWarning) => void;
  /** Đang xem trước một lần "Đổi": nhãn + tổng trước khi đổi. */
  preview?: { label: string; base: QuotationTotals } | null;
  tierRows?: TierRow[];
  onOpenCompare: () => void;
  copyAction?: ReactNode;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-body text-ink-2">
        {label}
        {hint && <span className="block text-caption text-ink-3">{hint}</span>}
      </dt>
      <dd className="text-right text-body font-semibold">{children}</dd>
    </div>
  );
}

/** Panel tổng dính phải (340px): thẻ giá/pax · số tổng · so sánh phương án · kiểm tra trước khi gửi. */
export function SummaryPanel(props: SummaryPanelProps) {
  const { quote, calculation: calc, floorPct } = props;
  const t = calc.totals;
  const below = calc.floorGapPerPaxUsd !== null;
  const names = optionNames(quote);

  return (
    <div className="flex flex-col gap-5" aria-label="Tổng báo giá">
      {props.preview && <PreviewBanner label={props.preview.label} base={props.preview.base} next={t} />}
      <StatementCard
        totals={t}
        option={quote.selectedOption}
        optionName={names.get(quote.selectedOption)}
        pax={quote.pax}
        groupFoc={quote.groupFoc}
        exchangeRate={quote.exchangeRate}
        floorPct={floorPct}
        floorGapPerPaxUsd={calc.floorGapPerPaxUsd}
      />
      {props.copyAction && <div className="-mt-2 flex flex-col">{props.copyAction}</div>}
      {quote.totalsSnapshot && (
        <p className="-mt-3 text-caption text-ink-3">
          Tổng chốt lúc gửi {formatDateTime(quote.totalsSnapshot.capturedAt)}:{' '}
          <MoneyText value={quote.totalsSnapshot.pricePerPaxUsd} currency="USD" unit="/pax" /> · lãi gộp{' '}
          {formatPercent(quote.totalsSnapshot.marginPct)} — báo cáo dùng số này.
        </p>
      )}
      <dl className="divide-y divide-rule" aria-live="polite">
        <Row label="Tổng vốn">
          <MoneyText value={t.totalCostUsd} currency="USD" />
        </Row>
        <Row label="Doanh thu">
          <MoneyText value={t.totalRevenueUsd} currency="USD" />
        </Row>
        <Row label="Lãi gộp">
          <MoneyText value={t.grossMarginUsd} currency="USD" />{' '}
          <span className={below ? 'num text-gold-ink' : 'num'}>
            {formatMarginPct(t.marginPct, floorPct)}
          </span>
        </Row>
        {quote.apiDetail && singleSupplementIncluded(quote.apiDetail) ? (
          // E1-06: báo giá API — tổng phụ thu phòng đơn các dòng lưu trú, đã cộng vào tổng và giá/pax.
          <Row label="Phụ thu phòng đơn" hint="đã cộng vào tổng">
            <MoneyText value={t.singleSupplementPerPaxUsd} currency="USD" />
          </Row>
        ) : (
          <Row label="Phụ thu phòng đơn / pax" hint="không cộng vào giá/pax">
            <MoneyText value={t.singleSupplementPerPaxUsd} currency="USD" />
          </Row>
        )}
      </dl>
      <OptionCompare
        options={calc.options}
        selected={quote.selectedOption}
        labels={names}
        floorPct={floorPct}
        editable={props.editable}
        onSelect={props.onSelectOption}
      />
      <section aria-labelledby="tier-mini-title" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id="tier-mini-title" className="font-sans text-label tracking-[0.06em] text-ink-3">
            Giá/pax theo bậc khách
          </h3>
          <Button variant="link" size="xs" className="h-auto p-0" onClick={props.onOpenCompare}>
            Xem đủ <ArrowRight aria-hidden />
          </Button>
        </div>
        <PaxTierTable
          rows={props.tierRows}
          names={names}
          floorPct={floorPct}
          selected={quote.selectedOption}
          pax={quote.pax}
          compact
        />
      </section>
      <PreSendChecklist
        quote={quote}
        calculation={calc}
        ruleNames={props.ruleNames}
        floorPct={floorPct}
        editable={props.editable}
        onToggleRule={props.onToggleRule}
        onJump={props.onJump}
      />
      <p className="border-t border-rule pt-3 text-caption text-ink-3">
        Tạo {formatDateTime(quote.createdAt).slice(0, 10)} bởi {props.ownerName} · Sửa lúc{' '}
        {formatDateTime(quote.updatedAt)}
      </p>
    </div>
  );
}
