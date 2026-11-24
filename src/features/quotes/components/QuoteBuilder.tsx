import { useMemo, useState } from 'react';
import styles from './QuoteBuilder.module.css';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { SaveIndicator } from '@/components/common/SaveIndicator';
import { StatusStamp } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import type { Id, ServiceType } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useUsers } from '@/features/admin/hooks/use-admin';
import { useRegions, useSegments } from '@/features/settings/hooks/use-catalog';
import { useBuilderActions } from '../hooks/use-builder-actions';
import { useBuilderShortcuts } from '../hooks/use-builder-shortcuts';
import { useBuilderView } from '../hooks/use-builder-view';
import { usePaxTiers } from '../hooks/use-pax-tiers';
import { useQuoteDraft } from '../hooks/use-quote-draft';
import { useSwapController } from '../hooks/use-swap-controller';
import { usePartnerSuggestions, useQuotationRevisions, useQuoteCalculation } from '../hooks/use-quotes';
import { PricePeek, usePricePeek } from '@/features/rates/components/PricePeek';
import type { Quotation, QuotationDay } from '../services/quotation.types';
import { formatQuoteCode, isEditableStatus } from '../utils/revision';
import { BuilderItinerary } from './BuilderItinerary';
import { BuilderWorkspace } from './BuilderWorkspace';
import { CopyTextButton } from './export/CopyTextButton';
import { PriceDrawer } from './drawer/PriceDrawer';
import { DayDialog } from './itinerary/DayDialog';
import { EditableTitle } from './header/EditableTitle';
import { GroupInfoStrip } from './header/GroupInfoStrip';
import { QuoteActions } from './header/QuoteActions';
import { QuoteStateBanner } from './header/QuoteStateBanner';
import { StageProgress } from './header/StageProgress';
import { useRuleToggle } from './use-rule-toggle';

/** S18 — Trình tạo báo giá (khuôn Lịch trình + panel): sửa tại chỗ, tự lưu 2 giây, panel tổng dính phải. */
export function QuoteBuilder({ quote }: { quote: Quotation }) {
  const { can, user } = usePermissions();
  const canAct = can('quotes.edit', { ownerId: quote.ownerId });
  const editable = canAct && isEditableStatus(quote);
  const d = useQuoteDraft(quote);
  const draft = d.draft ?? quote;
  const { calculation, floorPct, rules, ctx } = useQuoteCalculation(draft);
  const tiers = usePaxTiers(draft, ctx);
  const actions = useBuilderActions(quote, d);
  const view = useBuilderView(draft);
  const segments = useSegments().data ?? [];
  const regionData = useRegions().data;
  const regions = useMemo(() => regionData ?? [], [regionData]);
  const partners = usePartnerSuggestions().data ?? [];
  const revisions = useQuotationRevisions(quote.id).data ?? [];
  const users = useUsers().data;
  const [drawer, setDrawer] = useState<{ open: boolean; type?: ServiceType }>({ open: false });
  const [editDay, setEditDay] = useState<QuotationDay | null>(null);
  const ruleToggle = useRuleToggle(draft, calculation, actions);
  const peek = usePricePeek();

  const ownerName =
    (quote.ownerId === user?.id ? user?.name : users?.data?.find((u) => u.id === quote.ownerId)?.name) ??
    'Sale';
  const regionNames = useMemo(() => new Map(regions.map((r) => [r.id, r.name])), [regions]);
  const segmentName = segments.find((s) => s.id === draft.segmentId)?.name;
  const swap = useSwapController({
    quote: draft,
    ctx,
    actions,
    regionNames,
    segmentName,
    showItem: view.showItem,
  });
  const code = formatQuoteCode(quote.code, quote.revision);
  const day = draft.itinerary.find((x) => x.dayNo === view.selectedDay);
  const save = async () => editable && (await d.flush()) && toast.success('Đã lưu nháp');
  const openDrawer = (dayNo: number, type?: ServiceType) => {
    view.setSelectedDay(dayNo);
    view.expand(dayNo);
    setDrawer({ open: true, type });
  };
  const onAdded = (ids: Id[]) => {
    setDrawer({ open: false });
    view.expand(view.selectedDay);
    if (ids[0]) view.showItem(ids[0]);
  };

  useBuilderShortcuts({
    canAdd: editable,
    onAdd: () => openDrawer(view.selectedDay),
    onPrevDay: () => view.stepDay(-1),
    onNextDay: () => view.stepDay(1),
    onSave: () => void save(),
  });

  return (
    <div className={styles.root}>
      <PageHeader
        className="quotation-page-header"
        code={code}
        status={
          <>
            <StatusStamp entity="quotation" status={quote.status} />
            {editable && (
              <SaveIndicator state={d.saveState} savedAt={d.savedAt} onRetry={d.retry} className="ml-2" />
            )}
          </>
        }
        title={
          <EditableTitle
            value={draft.tourName}
            editable={editable}
            onCommit={(tourName) => d.editHeader({ tourName })}
          />
        }
        actions={
          <QuoteActions
            quote={quote}
            calculation={calculation}
            canAct={canAct}
            flush={d.flush}
            revisions={revisions}
          />
        }
      >
        {quote.status === 'confirmed' && quote.fulfilmentStage && (
          <StageProgress stage={quote.fulfilmentStage} quoteId={quote.id} />
        )}
        <QuoteStateBanner quote={quote} revisions={revisions} canAct={canAct} ownerName={ownerName} />
      </PageHeader>
      <GroupInfoStrip
        quote={draft}
        segments={segments}
        partners={partners}
        editable={editable}
        onLiveChange={d.editHeader}
      />

      {!calculation ? (
        <div
          className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_var(--spacing-summary-panel)]"
          aria-busy="true"
        >
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <BuilderWorkspace
          quote={draft}
          calculation={calculation}
          floorPct={floorPct}
          ruleNames={new Map((rules ?? []).map((r) => [r.id, r.name]))}
          editable={editable}
          ownerName={ownerName}
          actions={actions}
          swap={swap}
          tiers={tiers}
          copyAction={
            <CopyTextButton
              quote={draft}
              code={code}
              calculation={calculation}
              tierRows={tiers.rows}
              focPerPaying={tiers.focPerPaying}
            />
          }
          onToggleRule={ruleToggle.fromPanel}
          onJump={view.jump}
          itinerary={
            <BuilderItinerary
              quote={draft}
              calculation={calculation}
              editable={editable}
              floorPct={floorPct}
              regionNames={regionNames}
              view={view}
              actions={actions}
              draft={d}
              ruleToggle={ruleToggle}
              peek={peek}
              onAdd={openDrawer}
              onEditDay={setEditDay}
            />
          }
        />
      )}

      <PriceDrawer
        open={drawer.open}
        onOpenChange={(open) => setDrawer((s) => ({ ...s, open }))}
        quote={draft}
        dayNo={view.selectedDay}
        initialType={drawer.type}
        regionName={day?.regionId ? regionNames.get(day.regionId) : undefined}
        segmentName={segmentName}
        onAddRates={actions.addRateItems}
        onAddManual={actions.addManualItem}
        onAdded={onAdded}
      />
      <DayDialog
        day={editDay}
        regions={regions}
        onOpenChange={(open) => !open && setEditDay(null)}
        onSave={(next) =>
          void actions.updateDays(draft.itinerary.map((x) => (x.dayNo === next.dayNo ? next : x)))
        }
      />
      {ruleToggle.dialog}
      <PricePeek {...peek.props} />
    </div>
  );
}
