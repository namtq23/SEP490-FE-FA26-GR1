import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { USE_MOCK } from '@/lib/config';
import { usePartners, usePartnerAccess } from '../hooks/use-partners';
import { PartnerFormDialog } from '../components/PartnerFormDialog';
import { PartnerError } from '../components/PartnerError';
import { partnerUsage } from '../services/partners.types';
import s from '../components/PartnerUi.module.css';

export function PartnerListPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const query = usePartners({
    search: params.get('q') ?? '',
    country: params.get('country') ?? '',
    page,
    pageSize: 20,
  });
  const { canWrite } = usePartnerAccess();
  const [adding, setAdding] = useState(false);
  if (USE_MOCK)
    return (
      <Banner
        variant="info"
        title="Danh bạ đối tác dùng dữ liệu DB"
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
        title="Đối tác đại lý"
        description="Danh bạ agent gửi yêu cầu và đặt đoàn với BBK."
        actions={
          canWrite && (
            <Button onClick={() => setAdding(true)}>
              <Plus aria-hidden />
              Thêm đối tác
            </Button>
          )
        }
      />
      <form
        key={`${params.get('q')}-${params.get('country')}`}
        className={s.filters}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const next = new URLSearchParams();
          for (const key of ['q', 'country']) {
            const value = String(data.get(key) ?? '').trim();
            if (value) next.set(key, value);
          }
          setParams(next);
        }}
      >
        <label className={`${s.field} ${s.search}`}>
          <span>Tìm đối tác</span>
          <Input
            name="q"
            aria-label="Tìm đối tác"
            defaultValue={params.get('q') ?? ''}
            maxLength={255}
            placeholder="Mã, tên đại lý hoặc người liên hệ…"
          />
        </label>
        <label className={s.field}>
          <span>Quốc gia</span>
          <Input
            name="country"
            aria-label="Lọc quốc gia"
            defaultValue={params.get('country') ?? ''}
            maxLength={100}
            placeholder="Ví dụ: TW"
          />
        </label>
        <Button type="submit" variant="outline">
          <Search aria-hidden />
          Tìm kiếm
        </Button>
        {(params.has('q') || params.has('country')) && (
          <Button variant="ghost" type="button" onClick={() => setParams({})}>
            Xoá lọc
          </Button>
        )}
      </form>
      <PartnerError error={query.error} retry={() => void query.refetch()} />
      {query.isPending ? (
        <p role="status">Đang tải đối tác…</p>
      ) : (
        !query.isError && (
          <>
            <div className={s.table}>
              <table>
                <thead>
                  <tr>
                    <th>Mã / tên đối tác</th>
                    <th>Quốc gia</th>
                    <th>Người liên hệ</th>
                    <th>Email / điện thoại</th>
                    <th>Sử dụng</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {query.data?.data.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <code>{p.code}</code>
                        <div>
                          <Link to={`/partners/${p.id}`}>{p.name}</Link>
                        </div>
                      </td>
                      <td>{p.country || '—'}</td>
                      <td>{p.contactName || '—'}</td>
                      <td>
                        {p.email || '—'}
                        <div className={s.subtle}>{p.phone || '—'}</div>
                      </td>
                      <td>
                        {partnerUsage(p)
                          ? `${p.quotationCount} báo giá · ${p.requestCount} yêu cầu`
                          : 'Chưa liên kết'}
                      </td>
                      <td>
                        <Button variant="link" size="sm" asChild>
                          <Link to={`/partners/${p.id}`}>Xem →</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {!query.data?.data.length && (
                    <tr>
                      <td colSpan={6}>
                        <div className={s.empty}>
                          <h2>Chưa có đối tác phù hợp</h2>
                          <p className={s.subtle}>Thay đổi bộ lọc hoặc thêm đại lý đầu tiên.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className={s.footer}>
              <p className={s.subtle}>
                {query.data?.meta.total ?? 0} đối tác · Trang {page}/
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
      {adding && <PartnerFormDialog close={() => setAdding(false)} />}
    </div>
  );
}
