import { Link, useSearchParams } from 'react-router';
import { Plus, Search, X } from 'lucide-react';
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
import { TourError, TourField, TourHeading, TourNotice, TourPage } from '../components/TourUi';
import s from './TourListPage.module.css';

export function TourListPage() {
  const [params, setParams] = useSearchParams();
  const { can, user } = usePermissions();
  // Quản trị: chỉ thấy tour dùng chung (BE ẩn tour riêng của người khác), xem và gỡ chia sẻ.
  const moderator = can('tours.moderate') && !can('quotes.view');
  const fromUrl = tourQueryFromParams(params);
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
  return (
    <TourPage>
      <TourHeading
        title={moderator ? 'Tour đang dùng chung' : 'Tour mẫu'}
        description={
          moderator
            ? 'Tour seller đã chia sẻ cho cả phòng. Quản trị chỉ xem và gỡ chia sẻ tour không còn phù hợp.'
            : 'Chương trình theo từng ngày, dùng chung cho mọi seller khi lập báo giá cho đoàn.'
        }
        actions={
          can('quotes.edit') && (
            <Button asChild>
              <Link to="/tours/new">
                <Plus aria-hidden />
                Tạo tour
              </Link>
            </Button>
          )
        }
      />
      <div className={s.filters}>
        <TourField label="Tìm tour">
          <div className={s.search}>
            <Search size={16} aria-hidden />
            <Input
              aria-label="Tìm tour"
              placeholder="Tên tour hoặc mã (vd TM-0131)…"
              value={params.get('q') ?? ''}
              onChange={(e) => filter('q', e.target.value)}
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
      {query.isPending ? (
        <p role="status">Đang tải tour…</p>
      ) : (
        !query.isError && (
          <>
            <div className={s.table}>
              <table>
                <thead>
                  <tr>
                    <th>Mã tour</th>
                    <th>Tên tour</th>
                    <th>Thời lượng</th>
                    <th>Lịch trình</th>
                    <th>Người tạo</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data?.data.map((tour) => (
                    <tr key={tour.id}>
                      <td>
                        <code className={s.code} title={CODE_HINT}>
                          {tour.code}
                        </code>
                      </td>
                      <td>
                        <Link to={`/tours/${tour.id}`}>{tour.name}</Link>
                        {tour.status === 'DRAFT' && (
                          <span className={s.draft} title="Tour riêng — chỉ bạn thấy">
                            Riêng
                          </span>
                        )}
                        {tour.description && <p className={s.desc}>{tour.description}</p>}
                      </td>
                      <td>{tour.durationDays} ngày</td>
                      <td>
                        {tour.plannedDayCount}/{tour.durationDays} ngày đã soạn
                      </td>
                      <td>{isTourOwner(tour, user?.id) ? 'Bạn' : tour.createdByName}</td>
                      <td>
                        <div className={s.rowActions}>
                          <Button variant="link" asChild>
                            <Link to={`/tours/${tour.id}`}>Xem chi tiết →</Link>
                          </Button>
                          {can('quotes.edit') && tour.status !== 'ARCHIVED' && (
                            <DuplicateTourButton
                              tourId={tour.id}
                              tourName={tour.name}
                              tourCode={tour.code}
                              variant="link"
                            />
                          )}
                          {can('quotes.edit') && isTourOwner(tour, user?.id) && (
                            <DeleteTourButton tourId={tour.id} tourName={tour.name} variant="link" />
                          )}
                          {moderator && tour.status === 'ACTIVE' && !isTourOwner(tour, user?.id) && (
                            <UnpublishButton
                              tourId={tour.id}
                              ownerName={tour.createdByName}
                              className="text-danger"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!query.data?.data.length && (
                    <tr>
                      <td colSpan={6}>
                        <div className={s.empty}>
                          <h2>Chưa có tour phù hợp</h2>
                          <p>
                            {moderator
                              ? 'Chưa có tour nào đang dùng chung, hoặc thay đổi bộ lọc.'
                              : 'Tạo tour đầu tiên hoặc thay đổi bộ lọc.'}
                          </p>
                          {(active.length > 0 || page > 1) && (
                            <Button variant="outline" onClick={() => setParams({})}>
                              Xoá lọc
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className={s.footer}>
              <TourNotice>
                {query.data?.meta.total ?? 0} tour mẫu ·{' '}
                {moderator
                  ? 'Gỡ chia sẻ đưa tour về Nháp của người tạo; báo giá đã tạo giữ nguyên.'
                  : 'Dùng chung cho mọi seller; chỉ người tạo được sửa.'}
              </TourNotice>
              <div>
                <Button
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() =>
                    setParams((p) => {
                      p.set('page', String(page - 1));
                      return p;
                    })
                  }
                >
                  Trước
                </Button>
                <span>
                  Trang {page} / {Math.max(1, query.data?.meta.totalPages ?? 0)}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= (query.data?.meta.totalPages ?? 0)}
                  onClick={() =>
                    setParams((p) => {
                      p.set('page', String(page + 1));
                      return p;
                    })
                  }
                >
                  Sau
                </Button>
              </div>
            </div>
          </>
        )
      )}
    </TourPage>
  );
}
