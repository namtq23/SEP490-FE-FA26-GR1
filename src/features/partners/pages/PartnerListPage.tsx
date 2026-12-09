import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PaginationBar, pageSizeFromParams } from '@/components/common/DataTable';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { USE_MOCK } from '@/lib/config';
import { useOwnerCandidates, usePartners, usePartnerAccess } from '../hooks/use-partners';
import { PartnerFormDialog } from '../components/PartnerFormDialog';
import { PartnerError } from '../components/PartnerError';
import { partnerUsage } from '../services/partners.types';
import s from '../components/PartnerUi.module.css';
import { partnerCountryName } from '../utils/partner-validation';

const ALL_OWNERS = '__all__';

export function PartnerListPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = pageSizeFromParams(params);
  const query = usePartners({
    search: params.get('q') ?? '',
    country: params.get('country') ?? '',
    owner: params.get('owner') ?? undefined,
    page,
    pageSize,
  });
  const { canWrite, canViewAll } = usePartnerAccess();
  const candidates = useOwnerCandidates(canViewAll);
  const [adding, setAdding] = useState(false);
  if (USE_MOCK)
    return (
      <Banner
        variant="info"
        title="Danh bạ đối tác dùng dữ liệu DB"
        detail="Thoát chế độ demo báo giá và đăng nhập tài khoản API để sử dụng."
      />
    );
  /** Lọc sale phụ trách áp ngay khi chọn (không cần bấm Tìm kiếm). */
  const changeOwner = (owner: string) =>
    setParams((old) => {
      const p = new URLSearchParams(old);
      if (owner === ALL_OWNERS) p.delete('owner');
      else p.set('owner', owner);
      p.delete('page');
      return p;
    });
  const changePage = (next: number) =>
    setParams((old) => {
      const p = new URLSearchParams(old);
      p.set('page', String(next));
      return p;
    });
  const changePageSize = (size: number) =>
    setParams((old) => {
      const p = new URLSearchParams(old);
      p.set('pageSize', String(size));
      p.delete('page');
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
          const owner = params.get('owner');
          if (owner) next.set('owner', owner);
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
        {canViewAll && (
          <div className={s.field}>
            <span>Sale phụ trách</span>
            <Select value={params.get('owner') ?? ALL_OWNERS} onValueChange={changeOwner}>
              <SelectTrigger aria-label="Lọc sale phụ trách" className="min-w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_OWNERS}>Tất cả</SelectItem>
                <SelectItem value="unassigned">Chưa phân công</SelectItem>
                {(candidates.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <Button type="submit" variant="outline">
          <Search aria-hidden />
          Tìm kiếm
        </Button>
        {(params.has('q') || params.has('country') || params.has('owner')) && (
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
            <div className={s.card}>
              <div className={s.table}>
                <table>
                  <thead>
                    <tr>
                      <th>Mã / tên đối tác</th>
                      <th>Quốc gia</th>
                      <th>Người liên hệ</th>
                      <th>Email / điện thoại</th>
                      <th>Sale phụ trách</th>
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
                        <td>{partnerCountryName(p.country) ?? '—'}</td>
                        <td>{p.contactName || '—'}</td>
                        <td>
                          {p.email || '—'}
                          <div className={s.subtle}>{p.phone || '—'}</div>
                        </td>
                        <td>
                          {p.owner ? p.owner.fullName : <span className={s.subtle}>Chưa phân công</span>}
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
                        <td colSpan={7}>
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
              <PaginationBar
                page={page}
                pageCount={query.data?.meta.totalPages ?? 0}
                pageSize={pageSize}
                total={query.data?.meta.total ?? 0}
                onPageChange={changePage}
                onPageSizeChange={changePageSize}
              />
            </div>
          </>
        )
      )}
      {adding && <PartnerFormDialog close={() => setAdding(false)} />}
    </div>
  );
}
