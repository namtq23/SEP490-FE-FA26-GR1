import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Id } from '@/types/common';
import type { BuilderActions } from '../hooks/use-builder-actions';
import type { useSwapController } from '../hooks/use-swap-controller';
import type { Quotation } from '../services/quotation.types';
import type { TierRow } from '../utils/pax-tiers';
import type { QuotationCalculation, QuoteWarning } from '../utils/pricing.types';
import { OptionCompareTab } from './compare/OptionCompareTab';
import { MobileSummaryBar } from './summary/MobileSummaryBar';
import { SummaryPanel } from './summary/SummaryPanel';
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
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_var(--spacing-summary-panel)]">
      <Tabs value={tab} onValueChange={(v) => setTab(v as BuilderTab)} className="min-w-0 gap-4">
        <TabsList
          variant="line"
          className="h-auto w-full justify-start gap-4 rounded-none border-b border-rule-strong p-0"
        >
          <TabsTrigger value="itinerary" className="h-10 flex-none rounded-none px-1 text-body">
            Lịch trình &amp; dịch vụ
          </TabsTrigger>
          <TabsTrigger value="compare" className="h-10 flex-none rounded-none px-1 text-body">
            So sánh phương án
            <span className="text-caption font-normal text-ink-3 tabular-nums">{optionCount}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="itinerary" className="min-w-0">
          <SwapContext.Provider value={editable ? swap.value : null}>{props.itinerary}</SwapContext.Provider>
        </TabsContent>
        <TabsContent value="compare" className="min-w-0">
          <OptionCompareTab
            quote={quote}
            calculation={calculation}
            floorPct={props.floorPct}
            editable={editable}
            actions={props.actions}
            tiers={props.tiers}
          />
        </TabsContent>
      </Tabs>
      <aside
        id="summary-panel"
        aria-label="Tổng báo giá"
        className="xl:sticky xl:top-16 xl:max-h-[calc(100vh-5rem)] xl:self-start xl:overflow-y-auto xl:border-l xl:border-rule-strong xl:pb-4 xl:pl-6"
      >
        <SummaryPanel
          quote={swap.preview?.quote ?? quote}
          calculation={shown}
          floorPct={props.floorPct}
          ruleNames={props.ruleNames}
          editable={editable && !swap.preview}
          ownerName={props.ownerName}
          onSelectOption={(code) => void props.actions.selectOption(code)}
          onToggleRule={props.onToggleRule}
          onJump={props.onJump}
          preview={swap.preview && swap.previewCalc ? { label: swap.preview.label, base: previewBase } : null}
          tierRows={props.tiers.rows}
          onOpenCompare={() => setTab('compare')}
          copyAction={props.copyAction}
        />
      </aside>
      <MobileSummaryBar totals={shown.totals} option={quote.selectedOption} />
    </div>
  );
}
