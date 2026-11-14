import { Link, useSearchParams } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useTours } from '../hooks/use-tours';
import { isTourOwner } from '../utils/ownership';
import { DuplicateTourButton } from '../components/DuplicateTourButton';
import { DeleteTourButton } from '../components/DeleteTourButton';
import { TourError, TourField, TourHeading, TourNotice, TourPage } from '../components/TourUi';
import s from './TourListPage.module.css';

export function TourListPage() {
  const [params, setParams] = useSearchParams();
  const { can, user } = usePermissions();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const duration = Number(params.get('days')) || undefined;
  const query = useTours({ page, pageSize: 20, search: params.get('q') ?? '', durationDays: duration });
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
        title="Tour mẫu"
        description="Chương trình theo từng ngày, dùng chung cho mọi seller khi lập báo giá cho đoàn."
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
              placeholder="Tên tour hoặc mã tour…"
              value={params.get('q') ?? ''}
              onChange={(e) => filter('q', e.target.value)}
            />
          </div>
        </TourField>
        <TourField label="Khu vực">
          <select aria-label="Khu vực" disabled>
            <option>Chưa hỗ trợ lọc khu vực</option>
          </select>
        </TourField>
        <TourField label="Thời lượng">
          <select
            aria-label="Thời lượng"
            value={duration ?? ''}
            onChange={(e) => filter('days', e.target.value)}
          >
            <option value="">Tất cả</option>
            {Array.from({ length: 60 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1} ngày
              </option>
            ))}
          </select>
        </TourField>
      </div>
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
                        <code>{tour.code}</code>
                      </td>
                      <td>
                        <Link to={`/tours/${tour.id}`}>{tour.name}</Link>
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
                            <DuplicateTourButton tourId={tour.id} tourName={tour.name} variant="link" />
                          )}
                          {can('quotes.edit') && isTourOwner(tour, user?.id) && (
                            <DeleteTourButton tourId={tour.id} tourName={tour.name} variant="link" />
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
                          <p>Tạo tour đầu tiên hoặc thay đổi bộ lọc.</p>
                          {(params.has('q') || params.has('days') || page > 1) && (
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
                {query.data?.meta.total ?? 0} tour mẫu · Dùng chung cho mọi seller; chỉ người tạo được sửa.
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
