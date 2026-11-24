import { useCallback, useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import type { Id } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isVisaTransport } from '@/features/group-operations/role-access';
import { TransportPricingWorkspace } from '@/features/transport-pricing/TransportPricingWorkspace';
import { VersionHistorySheet } from '@/features/price-sheets/components/VersionHistory';
import { CompareBoard } from '../components/board/CompareBoard';
import { CompareTray } from '../components/CompareTray';
import { SupplierGroupTable } from '../components/grouped/SupplierGroupTable';
import type { GroupedContext } from '../components/grouped/grouped-types';
import { PricePeek } from '../components/PricePeek';
import { RateEmpty } from '../components/RateEmpty';
import { RateFilters } from '../components/RateFilters';
import { RateFlatView } from '../components/RateFlatView';
import { RateViewToggle } from '../components/RateViewToggle';
import { SourceSheetSheet } from '../components/SourceSheetSheet';
import { useComparePicks } from '../hooks/use-compare-picks';
import { usePricePeek } from '../hooks/use-price-peek';
import { useRatePage } from '../hooks/use-rate-page';
import type { RateEntry } from '../services/rate.types';
import { MAX_BOARD } from '../utils/compare-board';
import { DEFAULT_EXCHANGE_RATE } from '../utils/rate-compare';

type SourceTarget = { sheetId: Id; focus: { serviceItemId: Id; segmentId: Id } };

/**
 * Kho giá (S16 + CAP-20): "Theo NCC" (gộp, mở rộng tại chỗ) hoặc "Theo ô giá"; xem nhanh NCC bằng
 * Sheet phải; so sánh ≤4 mục (khay đáy → bảng so sánh) và thêm thẳng vào báo giá Nháp.
 */
export function RateSearchPage() {
  const { user } = usePermissions();
  return isVisaTransport(user) ? (
    <TransportPricingWorkspace section="catalog">
      <RateSearchContent transportOnly />
    </TransportPricingWorkspace>
  ) : (
    <RateSearchContent />
  );
}
function RateSearchContent({ transportOnly = false }: { transportOnly?: boolean }) {
  const picks = useComparePicks();
  const page = useRatePage(picks.firstSegment, transportOnly);
  const { values, catalog } = page;
  const { can } = usePermissions();
  const peek = usePricePeek();
  const openPeek = peek.open;
  const [versions, setVersions] = useState<{ supplierId: Id; supplierName: string } | null>(null);
  const [source, setSource] = useState<SourceTarget | null>(null);
  const pickedIds = useMemo(() => picks.items.map((i) => i.serviceItemId), [picks.items]);
  const peekEntry = useCallback(
    (e: RateEntry) =>
      openPeek({
        supplierId: e.supplierId,
        serviceItemId: e.serviceItemId,
        segmentId: e.segmentId,
        useDate: values.date,
      }),
    [openPeek, values.date],
  );
  const showVersions = useCallback(
    (e: RateEntry) => setVersions({ supplierId: e.supplierId, supplierName: e.supplierName }),
    [],
  );

  const ctx: GroupedContext | null = page.type
    ? {
        type: page.type,
        useDate: values.date,
        exchangeRate: DEFAULT_EXCHANGE_RATE,
        segments: page.segments,
        summaries: page.summaryMap,
        regionName: catalog.regionName,
        starTierName: catalog.starTierName,
        picked: picks.items,
        max: MAX_BOARD,
        onToggle: picks.toggleEntry,
        // Mở từ tên NCC: dùng phân khúc đang lọc để tô cột và xét quy tắc theo phân khúc.
        onPeek: (t) =>
          openPeek({
            ...t,
            segmentId: t.segmentId ?? (values.segment !== 'all' ? values.segment : undefined),
          }),
      }
    : null;
  const active = page.view === 'supplier' ? page.grouped : page.flat;
  const empty = (
    <RateEmpty
      filtered={page.isFiltered}
      onClear={page.clear}
      onlyValid={page.onlyValid}
      onShowAll={() => page.setFilter('valid', '0')}
    />
  );
  const status =
    page.view === 'supplier'
      ? `${page.groups?.length ?? 0} NCC · ${page.groups?.reduce((n, g) => n + g.items.length, 0) ?? 0} mục`
      : `${page.flat.data?.length ?? 0} kết quả`;

  return (
    <div className="flex min-h-[calc(100dvh-var(--size-topbar)-3rem)] flex-col gap-4">
      {!transportOnly && (
        <PageHeader
          title="Kho giá"
          description="Giá NET đã duyệt theo ngày dùng — so ngay tại chỗ theo NCC, xem nhanh và so sánh tối đa 4 mục."
        />
      )}
      <div className="flex">
        <RateFilters
          values={values}
          allowedTypes={page.allowedTypes}
          onChange={page.setFilter}
          regions={catalog.regions}
          segments={catalog.segments}
          starTiers={catalog.starTiers}
          isFiltered={page.isFiltered}
          onClear={page.clear}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RateViewToggle value={page.view} onChange={page.setView} supplierDisabled={!page.type} />
        <span className="text-caption text-ink-3" aria-live="polite">
          {status} · đã chọn {picks.items.length}/{MAX_BOARD}
        </span>
      </div>
      {active.isError && (
        <Banner
          variant="danger"
          title="Chưa tải được Kho giá"
          action={
            <Button variant="outline" size="sm" onClick={() => void active.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {page.effectiveError && (
        <Banner
          variant="warning"
          title="Chưa tính được giá thực"
          detail="Cột Giá thực tạm trống; thử lại sau hoặc bỏ số đêm/số khách."
        />
      )}
      {!active.isError &&
        (page.view === 'supplier' && ctx ? (
          <SupplierGroupTable
            groups={page.groups}
            isLoading={page.grouped.isLoading}
            ctx={ctx}
            onPickSupplier={(g) => picks.toggleSupplier(g, page.referenceSegment)}
            empty={empty}
          />
        ) : (
          <RateFlatView
            data={page.flat.data}
            isLoading={page.flat.isLoading}
            pickedIds={pickedIds}
            onToggle={picks.toggleEntry}
            effective={page.effective}
            useDate={values.date}
            type={page.type}
            showSegment={values.segment === 'all'}
            segmentName={catalog.segmentName}
            starTierName={catalog.starTierName}
            onVersions={showVersions}
            onPeek={peekEntry}
            onOpenSource={(e) =>
              e.sheetId &&
              setSource({
                sheetId: e.sheetId,
                focus: { serviceItemId: e.serviceItemId, segmentId: e.segmentId },
              })
            }
            empty={empty}
          />
        ))}
      <CompareTray
        items={picks.items}
        onRemove={picks.remove}
        onClear={picks.clear}
        onCompare={() => picks.setBoardOpen(true)}
      />
      <CompareBoard
        open={picks.boardOpen}
        onOpenChange={picks.setBoardOpen}
        items={picks.items}
        useDate={values.date}
        segments={catalog.segments.filter((s) => !s.disabled)}
        defaultSegmentId={values.segment !== 'all' ? values.segment : picks.firstSegment}
        exchangeRate={DEFAULT_EXCHANGE_RATE}
        onRemove={picks.remove}
        onPeek={(item, segmentId) =>
          openPeek({
            supplierId: item.supplierId,
            serviceItemId: item.serviceItemId,
            segmentId,
            useDate: values.date,
          })
        }
        canAdd={can('quotes.edit')}
      />
      <PricePeek {...peek.props} />
      <VersionHistorySheet
        open={!!versions}
        onOpenChange={(o) => !o && setVersions(null)}
        supplierId={versions?.supplierId}
        supplierName={versions?.supplierName}
        onOpenSheet={(sheetId) => {
          setVersions(null);
          setSource({ sheetId, focus: { serviceItemId: '', segmentId: '' } });
        }}
      />
      <SourceSheetSheet
        sheetId={source?.sheetId}
        focus={source?.focus}
        onOpenChange={(o) => !o && setSource(null)}
      />
    </div>
  );
}
