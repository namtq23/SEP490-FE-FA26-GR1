import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import type { Id } from '@/types/common';
import type { BuilderActions } from '../hooks/use-builder-actions';
import type { useSwapController } from '../hooks/use-swap-controller';
import type { Quotation } from '../services/quotation.types';
import type { TierRow } from '../utils/pax-tiers';
import type { QuotationCalculation, QuoteWarning } from '../utils/pricing.types';
import { OptionCompareTab } from './compare/OptionCompareTab';
import { MobileSummaryBar } from './summary/MobileSummaryBar';
import { BottomSummary } from './summary/BottomSummary';
import { PreSendChecklist } from './summary/PreSendChecklist';
import { PreviewBanner } from './summary/PreviewBanner';
import { SwapContext } from './swap/swap-context';

export type BuilderTab = 'itinerary' | 'compare';

interface BuilderWorkspaceProps {
  quote: Quotation;
  calculation: QuotationCalculation;
  floorPct: number | null;
  ruleNames: Map<Id, string>;
  editable: boolean;
  ownerName: string;
  actions: BuilderActions;
  swap: ReturnType<typeof useSwapController>;
  tiers: { rows: TierRow[] | undefined; focPerPaying: number };
  itinerary: ReactNode;
  /** "Sao chép cho WeChat/Zalo" — đặt ngay dưới thẻ giá/pax. */
  copyAction: ReactNode;
  onToggleRule: (ruleId: Id, enabled: boolean, name: string) => void;
  onJump: (warning: QuoteWarning) => void;
}

/** Cột trái có 2 tab (Lịch trình · So sánh phương án) + panel tổng dính phải (xem trước khi "Đổi"). */
export function BuilderWorkspace(props: BuilderWorkspaceProps) {
  const { quote, calculation, swap, editable } = props;
  const [params, setParams] = useSearchParams();
  const tab: BuilderTab = params.get('tab') === 'compare' ? 'compare' : 'itinerary';
  const setTab = (next: BuilderTab) =>
    setParams(
      (cur) => {
        const p = new URLSearchParams(cur);
        if (next === 'compare') p.set('tab', 'compare');
        else p.delete('tab');
        return p;
      },
      { replace: true },
    );
  const shown = swap.previewCalc ?? calculation;
  const previewCode = swap.preview?.quote.selectedOption;
  const previewBase = calculation.options.find((o) => o.code === previewCode) ?? calculation.totals;
  const optionCount = calculation.options.length;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {tab === 'itinerary' ? (
        <SwapContext.Provider value={editable ? swap.value : null}>{props.itinerary}</SwapContext.Provider>
      ) : (
        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-serif text-section">So sánh phương án · {optionCount}</h2>
            <Button variant="outline" onClick={() => setTab('itinerary')}>
              Quay lại lịch trình
            </Button>
          </div>
          <OptionCompareTab
            quote={quote}
            calculation={calculation}
            floorPct={props.floorPct}
            editable={editable}
            actions={props.actions}
            tiers={props.tiers}
          />
        </section>
      )}
      {swap.preview && swap.previewCalc && (
        <PreviewBanner label={swap.preview.label} base={previewBase} next={shown.totals} />
      )}
      <BottomSummary
        quote={swap.preview?.quote ?? quote}
        calculation={shown}
        floorPct={props.floorPct}
        editable={editable && !swap.preview}
        onSelect={(code) => void props.actions.selectOption(code)}
        onCompare={() => {
          setTab('compare');
          document.getElementById('main')?.scrollIntoView({ behavior: 'smooth' });
        }}
      >
        {tab === 'compare' && (
          <details className="border-t border-rule pt-3">
            <summary className="cursor-pointer text-caption text-ink-2">
              Kiểm tra trước khi gửi · {shown.warnings.length} cảnh báo
            </summary>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <PreSendChecklist
                quote={quote}
                calculation={shown}
                ruleNames={props.ruleNames}
                floorPct={props.floorPct}
                editable={editable && !swap.preview}
                onToggleRule={props.onToggleRule}
                onJump={props.onJump}
              />
              <div>{props.copyAction}</div>
            </div>
          </details>
        )}
      </BottomSummary>
      <div className="lg:hidden">
        <MobileSummaryBar totals={shown.totals} option={quote.selectedOption} />
      </div>
    </div>
  );
}
