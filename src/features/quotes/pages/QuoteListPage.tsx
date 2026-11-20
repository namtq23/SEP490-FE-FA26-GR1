import { Plus, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { today } from '@/lib/clock';
import { formatPercent } from '@/lib/format';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { usePricingContext } from '@/features/rules/hooks/use-rules';
import { QuoteListFilters } from '../components/QuoteList/QuoteListFilters';
import { QuoteStatusTabs } from '../components/QuoteList/QuoteStatusTabs';
import { quoteColumns } from '../components/QuoteList/quote-columns';
import { useQuoteListParams } from '../hooks/use-quote-list-params';
import { useQuotations } from '../hooks/use-quotes';
import { countByStatus, matchesFilter, partnerOptions } from '../utils/list-filters';
import { IS_QUOTATION_DEMO, QUOTATION_DEMO_URL } from '@/lib/quotation-demo';
import { USE_MOCK } from '@/lib/config';
import { PendingFormDrafts } from '@/features/tours/components/PendingFormDrafts';
import { CreateQuoteButton } from '../components/TourPicker';

/** S17 — Báo giá: Sale thấy báo giá của mình; Quản lý/Tổng quản thấy tất cả (chỉ xem). */
export function QuoteListPage() {
  const navigate = useNavigate();
  const { can, user } = usePermissions();
  const viewAll = can('quotes.view_all');
  const canCreate = can('quotes.edit');
  const { filter, tab, update, clear, isFiltered } = useQuoteListParams();
  const list = useQuotations(viewAll ? {} : { ownerId: user?.id }, !!user);
  const floorPct = usePricingContext(today()).data?.marginFloorPct ?? null;

  const filtered = useMemo(
    () => list.data?.filter((r) => matchesFilter(r.quote, filter)),
    [list.data, filter],
  );
  const counts = useMemo(
    () => (filtered ? countByStatus(filtered.map((r) => r.quote)) : undefined),
    [filtered],
  );
  const rows = useMemo(
    () => (tab === 'all' ? filtered : filtered?.filter((r) => r.quote.status === tab)),
    [filtered, tab],
  );
  const partners = useMemo(() => partnerOptions((list.data ?? []).map((r) => r.quote)), [list.data]);
  const columns = useMemo(
    () => quoteColumns({ floorPct, showOwner: viewAll, showStatus: tab === 'all' }),
    [floorPct, viewAll, tab],
  );
  const anyBelowFloor =
    floorPct !== null && (rows ?? []).some((r) => r.pricePerPaxUsd > 0 && r.marginPct < floorPct);
  const total = list.data?.length ?? 0;

  // API thật: báo giá luôn gắn với một tour → nút mở hộp chọn tour. Mock giữ form thông tin đoàn cũ.
  const createButton =
    canCreate &&
    (USE_MOCK ? (
      <Button asChild>
        <Link to="/quotes/new">
          <Plus aria-hidden /> Tạo báo giá
        </Link>
      </Button>
    ) : (
      <CreateQuoteButton />
    ));

  const empty =
    total === 0 ? (
      <EmptyState
        title="Chưa có báo giá nào."
        description={canCreate ? 'Tạo báo giá đầu tiên từ yêu cầu của đối tác.' : undefined}
        action={createButton || undefined}
      />
    ) : (
      <EmptyState
        title="Không có kết quả với bộ lọc này"
        action={
          isFiltered ? (
            <Button variant="outline" onClick={clear}>
              Xoá lọc
            </Button>
          ) : undefined
        }
      />
    );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Báo giá"
        description={list.data ? (viewAll ? 'Tất cả báo giá · chỉ xem' : 'Báo giá của tôi') : undefined}
        actions={
          <>
            {/* MOCK_QUOTATION_DEMO: nút mở báo giá mẫu; xoá block này và import quotation-demo khi gỡ preview. */}
            {import.meta.env.DEV && !IS_QUOTATION_DEMO && (
              <Button variant="outline" asChild>
                <a href={QUOTATION_DEMO_URL}>Xem báo giá mẫu</a>
              </Button>
            )}
            {createButton}
          </>
        }
      />
      <QuoteStatusTabs value={tab} counts={counts} onChange={(status) => update({ status })}>
        {/* Tab Nháp gom mọi thứ chưa gửi: form đang soạn dở (chưa bấm Tạo) ở trên, báo giá Nháp ở dưới. */}
        {tab === 'draft' && canCreate && !USE_MOCK && <PendingFormDrafts />}
        {list.error ? (
          <Banner
            variant="danger"
            title="Chưa tải được danh sách báo giá"
            detail={list.error.message}
            action={
              <Button variant="outline" size="sm" onClick={() => void list.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            data={rows}
            isLoading={list.isLoading}
            getRowId={(r) => r.quote.id}
            onRowClick={(r) => navigate(`/quotes/${r.quote.id}`)}
            initialSorting={[]}
            empty={empty}
            caption="Danh sách báo giá"
            density="comfort"
            toolbar={
              <QuoteListFilters
                values={filter}
                partners={partners}
                isFiltered={isFiltered}
                onChange={update}
                onClear={clear}
              />
            }
          />
        )}
        {floorPct !== null && anyBelowFloor && (
          <p className="inline-flex items-center gap-1.5 text-caption text-ink-3">
            <TriangleAlert aria-hidden className="size-3.5 text-gold" strokeWidth={1.75} />
            Lãi gộp dưới sàn {formatPercent(floorPct, 0)} hiển thị màu vàng
          </p>
        )}
      </QuoteStatusTabs>
    </div>
  );
}
