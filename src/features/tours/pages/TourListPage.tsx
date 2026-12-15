import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { Map as MapIcon, Plus, Search, X } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { useFilterBarSearch } from '@/components/common/FilterBar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTourCreators, useTours } from '../hooks/use-tours';
import { DURATION_RANGES, durationRange, tourQueryFromParams } from '../utils/tour-filters';
import { CODE_HINT } from '../utils/tour-code';
import { isTourOwner } from '../utils/ownership';
import { DuplicateTourButton } from '../components/DuplicateTourButton';
import { DeleteTourButton } from '../components/DeleteTourButton';
import { UnpublishButton } from '../components/TourStatusPanel';
import { TourError, TourField, TourHeading, TourPage } from '../components/TourUi';
import s from './TourListPage.module.css';
import { DataTable, pageSizeFromParams } from '@/components/common/DataTable';
import type { TourPage as TourPageData } from '../services/tours.types';

/** Dòng danh sách tour: Tour kèm số ngày đã soạn lịch trình. */
type TourRow = TourPageData['data'][number];

export function TourListPage() {
  const [params, setParams] = useSearchParams();
  const { can, user } = usePermissions();
  const navigate = useNavigate();
  // Quản trị: chỉ thấy tour dùng chung (BE ẩn tour riêng của người khác), xem và gỡ chia sẻ.
  const moderator = can('tours.moderate') && !can('quotes.view');
  const pageSize = pageSizeFromParams(params);
  const fromUrl = tourQueryFromParams(params, pageSize);
  const tourQuery = moderator ? { ...fromUrl, status: 'ACTIVE' as const } : fromUrl;
  const page = tourQuery.page;
  const query = useTours(tourQuery);
  const creators = useTourCreators();
  const range = durationRange(params.get('days'));
  const by = tourQuery.createdBy;
  const others = (creators.data ?? []).filter((c) => String(c.id) !== user?.id);
  const byName = by === 'me' ? 'Của tôi' : others.find((c) => String(c.id) === by)?.name;
  const active = [
    params.get('q') && { key: 'q', label: `Tìm: "${params.get('q')}"` },
    range && { key: 'days', label: range.label },
    byName && { key: 'by', label: `Người tạo: ${byName}` },
    !moderator &&
      tourQuery.status && {
        key: 'status',
        label: tourQuery.status === 'DRAFT' ? 'Riêng của tôi' : 'Dùng chung',
      },
  ].filter((x): x is { key: string; label: string } => !!x);
  /** Cột danh sách chương trình — dùng DataTable chung để khung, lề, chiều cao dòng giống các danh sách khác. */
  const columns = useMemo<ColumnDef<TourRow, unknown>[]>(
    () => [
      {
        id: 'code',
        header: 'Mã chương trình',
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => (
          <code className="cursor-help font-mono text-mono text-ink-3" title={CODE_HINT}>
            {row.original.code}
          </code>
        ),
      },
      {
        id: 'name',
        header: 'Tên chương trình',
        meta: { className: 'w-1/4 min-w-72' },
        cell: ({ row }) => (
          <>
            <Link to={`/tours/${row.original.id}`} className="font-medium text-ink">
              {row.original.name}
            </Link>
            {row.original.status === 'DRAFT' && (
              <span className={s.draft} title="Chương trình riêng — chỉ bạn thấy">
                Riêng
              </span>
            )}
          </>
        ),
      },
      {
        id: 'duration',
        header: 'Thời lượng',
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => `${row.original.durationDays} ngày`,
      },
      {
        id: 'planned',
        header: 'Lịch trình',
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => `${row.original.plannedDayCount}/${row.original.durationDays} ngày đã soạn`,
      },
      {
        id: 'creator',
        header: 'Người tạo',
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => (isTourOwner(row.original, user?.id) ? 'Bạn' : row.original.createdByName),
      },
      {
        id: 'actions',
        header: 'Thao tác',
        enableSorting: false,
        meta: { className: 'whitespace-nowrap' },
        cell: ({ row }) => {
          const tour = row.original;
          return (
            <div className={s.rowActions}>
              {can('quotes.edit') && tour.status !== 'ARCHIVED' && (
                <DuplicateTourButton tourId={tour.id} tourName={tour.name} tourCode={tour.code} variant="link" />
              )}
              {can('quotes.edit') && isTourOwner(tour, user?.id) && (
                <DeleteTourButton tourId={tour.id} tourName={tour.name} variant="link" />
              )}
              {moderator && tour.status === 'ACTIVE' && !isTourOwner(tour, user?.id) && (
                <UnpublishButton tourId={tour.id} ownerName={tour.createdByName} className="text-danger" />
              )}
            </div>
          );
        },
      },
    ],
    [can, user?.id, moderator],
  );
  function filter(key: string, value: string) {
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }
  const [q, setQ] = useFilterBarSearch(params.get('q') ?? '', (next) => filter('q', next));
  return (
    <TourPage>
      <TourHeading
        title={moderator ? 'Chương trình dùng chung' : 'Chương trình tour'}
        description={
          moderator
            ? query.data
              ? `${query.data.meta.total} chương trình đang mở${active.length ? ' khớp bộ lọc' : ''}`
              : 'Chương trình đang mở'
            : 'Chương trình mẫu theo ngày để lập báo giá'
        }
        actions={
          can('quotes.edit') && (
            <Button asChild>
              <Link to="/tours/new">
                <Plus aria-hidden />
                Tạo chương trình
              </Link>
            </Button>
          )
        }
      />
      <div className={s.filters}>
        <TourField label="Tìm chương trình">
          <div className={s.search}>
            <Search size={16} aria-hidden />
            <Input
              aria-label="Tìm chương trình"
              placeholder="Tên hoặc mã chương trình (vd TM-0131)…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </TourField>
        <div className={s.group} role="group" aria-label="Thời lượng">
          <span className={s.groupLabel}>Thời lượng</span>
          <div className={s.chips}>
            <button type="button" className={s.chip} aria-pressed={!range} onClick={() => filter('days', '')}>
              Tất cả
            </button>
            {DURATION_RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                className={s.chip}
                aria-pressed={range?.key === r.key}
                onClick={() => filter('days', range?.key === r.key ? '' : r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className={s.group} role="group" aria-label="Người tạo">
          <span className={s.groupLabel}>Người tạo</span>
          <div className={s.chips}>
            <button type="button" className={s.chip} aria-pressed={!by} onClick={() => filter('by', '')}>
              Tất cả
            </button>
            {!moderator && (
              <button
                type="button"
                className={s.chip}
                aria-pressed={by === 'me'}
                onClick={() => filter('by', by === 'me' ? '' : 'me')}
              >
                Của tôi
              </button>
            )}
            <select
              aria-label="Seller khác"
              className={s.chipSelect}
              data-active={(by && by !== 'me') || undefined}
              value={by && by !== 'me' ? by : ''}
              onChange={(e) => filter('by', e.target.value)}
            >
              <option value="">Seller khác…</option>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.tourCount})
                </option>
              ))}
            </select>
          </div>
        </div>
        {!moderator && (
          <div className={s.group} role="group" aria-label="Trạng thái">
            <span className={s.groupLabel}>Trạng thái</span>
            <div className={s.chips}>
              {(
                [
                  ['', 'Tất cả'],
                  ['ACTIVE', 'Dùng chung'],
                  ['DRAFT', 'Riêng của tôi'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value || 'all'}
                  type="button"
                  className={s.chip}
                  aria-pressed={(tourQuery.status ?? '') === value}
                  onClick={() => filter('status', value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {active.length > 0 && (
        <div className={s.active} aria-label="Bộ lọc đang bật">
          {active.map((f) => (
            <button key={f.key} type="button" className={s.activeChip} onClick={() => filter(f.key, '')}>
              {f.label}
              <X size={12} aria-label="Bỏ lọc" />
            </button>
          ))}
          <Button variant="link" size="sm" onClick={() => setParams({}, { replace: true })}>
            Xoá lọc
          </Button>
        </div>
      )}
      <TourError error={query.error} retry={() => void query.refetch()} />
      {!query.isError && (
        <DataTable
          columns={columns}
          data={query.data?.data}
          isLoading={query.isPending}
          getRowId={(t) => String(t.id)}
          onRowClick={(t) => navigate(`/tours/${t.id}`)}
          density="comfort"
          caption="Danh sách chương trình tour"
          empty={
            <EmptyState
              icon={MapIcon}
              title="Chưa có chương trình phù hợp"
              description={
                moderator
                  ? 'Chưa có chương trình nào đang dùng chung, hoặc thay đổi bộ lọc.'
                  : 'Tạo chương trình đầu tiên hoặc thay đổi bộ lọc.'
              }
              action={
                (active.length > 0 || page > 1) && (
                  <Button variant="outline" onClick={() => setParams({})}>
                    Xoá lọc
                  </Button>
                )
              }
            />
          }
          serverPagination={{
            page,
            pageSize,
            total: query.data?.meta.total ?? 0,
            onChange: (next, size) =>
              setParams((p) => {
                p.set('page', String(next));
                p.set('pageSize', String(size));
                return p;
              }),
          }}
        />
      )}
    </TourPage>
  );
}
