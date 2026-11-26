import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Plus, Search, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { USE_MOCK } from '@/lib/config';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import { useTourRequestAccess, useTourRequests } from '../hooks/use-tour-requests';
import { TourRequestFormDialog } from '../components/TourRequestFormDialog';
import { PasteRequestDialog } from '../components/PasteRequestDialog';
import type { ParseResult } from '../services/tour-request-ai.types';
import { TourRequestError } from '../components/TourRequestError';
import s from '../components/TourRequestUi.module.css';

export function TourRequestListPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const query = useTourRequests({ search: params.get('q') ?? '', page, pageSize: 20 });
  const { canWrite } = useTourRequestAccess();
  const [adding, setAdding] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [source, setSource] = useState<{ text: string; parsed: ParseResult }>();
  if (USE_MOCK)
    return (
      <Banner
        variant="info"
        title="Yêu cầu tour dùng dữ liệu DB"
        detail="Thoát chế độ demo báo giá và đăng nhập tài khoản API để sử dụng."
      />
    );
  const changePage = (next: number) =>
    setParams((old) => {
      const p = new URLSearchParams(old);
      p.set('page', String(next));
      return p;
    });
  return (
    <div className={s.page}>
      <PageHeader
        title="Yêu cầu tour"
        description="Yêu cầu tour đối tác gửi — lập tour và báo giá từ đây."
        actions={
          canWrite && (
            <>
              <Button variant="outline" onClick={() => setAdding(true)}>
                <Plus aria-hidden />
                Ghi nhận yêu cầu
              </Button>
              <Button onClick={() => setPasting(true)}>
                <Sparkles aria-hidden />
                Dán yêu cầu đối tác
              </Button>
            </>
          )
        }
      />
      <form
        key={params.get('q')}
        className={s.filters}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const next = new URLSearchParams();
          const value = String(data.get('q') ?? '').trim();
          if (value) next.set('q', value);
          setParams(next);
        }}
      >
        <label className={`${s.field} ${s.search}`}>
          <span>Tìm yêu cầu</span>
          <Input
            name="q"
            aria-label="Tìm yêu cầu tour"
            defaultValue={params.get('q') ?? ''}
            maxLength={255}
            placeholder="Mã yêu cầu, mã hoặc tên đối tác…"
          />
        </label>
        <Button type="submit" variant="outline">
          <Search aria-hidden />
          Tìm kiếm
        </Button>
        {params.has('q') && (
          <Button variant="ghost" type="button" onClick={() => setParams({})}>
            Xoá lọc
          </Button>
        )}
      </form>
      <TourRequestError error={query.error} retry={() => void query.refetch()} />
      {query.isPending ? (
        <p role="status">Đang tải yêu cầu tour…</p>
      ) : (
        !query.isError && (
          <>
            <div className={s.table}>
              <table>
                <thead>
                  <tr>
                    <th>Mã / đối tác</th>
                    <th>Khởi hành dự kiến</th>
                    <th>Số khách</th>
                    <th>Đã lập tour</th>
                    <th>Ghi nhận lúc</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {query.data?.data.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <code>{r.requestCode}</code>
                        <div>
                          <Link to={`/tour-requests/${r.id}`}>{r.partnerName}</Link>
                        </div>
                        <div className={s.subtle}>{r.partnerCode}</div>
                      </td>
                      <td>{r.startDate ? formatDate(r.startDate) : '—'}</td>
                      <td>
                        {formatNumber(r.guestCount)} khách
                        <div className={s.subtle}>
                          {formatNumber(r.adultCount ?? 0)} NL · {formatNumber(r.childCount ?? 0)} TE
                        </div>
                      </td>
                      <td>{r.tourCount ? `${r.tourCount} tour` : 'Chưa lập'}</td>
                      <td>{formatDateTime(r.createdAt)}</td>
                      <td>
                        <Button variant="link" size="sm" asChild>
                          <Link to={`/tour-requests/${r.id}`}>Xem →</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {!query.data?.data.length && (
                    <tr>
                      <td colSpan={6}>
                        <div className={s.empty}>
                          <h2>Chưa có yêu cầu tour phù hợp</h2>
                          <p className={s.subtle}>Thay đổi bộ lọc hoặc ghi nhận yêu cầu đầu tiên.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className={s.footer}>
              <p className={s.subtle}>
                {formatNumber(query.data?.meta.total ?? 0)} yêu cầu · Trang {page}/
                {Math.max(1, query.data?.meta.totalPages ?? 0)}
              </p>
              <div className={s.actions}>
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => changePage(page - 1)}>
                  Trang trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= (query.data?.meta.totalPages ?? 0)}
                  onClick={() => changePage(page + 1)}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          </>
        )
      )}
      {pasting && (
        <PasteRequestDialog
          close={() => setPasting(false)}
          onManual={() => {
            setPasting(false);
            setAdding(true);
          }}
          onParsed={(parsed) => {
            setPasting(false);
            setSource(parsed);
            setAdding(true);
          }}
        />
      )}
      {adding && (
        <TourRequestFormDialog
          source={source}
          close={() => {
            setAdding(false);
            setSource(undefined);
          }}
        />
      )}
    </div>
  );
}
