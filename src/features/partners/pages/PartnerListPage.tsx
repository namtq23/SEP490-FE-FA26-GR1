import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { Handshake, Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, pageSizeFromParams } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { USE_MOCK } from '@/lib/config';
import { useOwnerCandidates, usePartners, usePartnerAccess } from '../hooks/use-partners';
import { PartnerFormDialog } from '../components/PartnerFormDialog';
import { PartnerError } from '../components/PartnerError';
import { partnerUsage, type Partner } from '../services/partners.types';
import s from '../components/PartnerUi.module.css';
import { partnerCountryName } from '../utils/partner-validation';

const ALL_OWNERS = '__all__';

/** Cột danh sách đối tác — dùng DataTable chung để khung, lề, chiều cao dòng giống các danh sách khác. */
const columns: ColumnDef<Partner, unknown>[] = [
  {
    id: 'name',
    header: 'Mã / tên đối tác',
    meta: { className: 'min-w-64' },
    cell: ({ row }) => (
      <div className="min-w-0">
        <code className="font-mono text-mono text-ink-3">{row.original.code}</code>
        <Link to={`/partners/${row.original.id}`} className="block font-medium text-ink">
          {row.original.name}
        </Link>
      </div>
    ),
  },
  {
    id: 'country',
    header: 'Quốc gia',
    meta: { className: 'whitespace-nowrap' },
    cell: ({ row }) => partnerCountryName(row.original.country) ?? '—',
  },
  { id: 'contact', header: 'Người liên hệ', cell: ({ row }) => row.original.contactName || '—' },
  {
    id: 'email',
    header: 'Email / điện thoại',
    cell: ({ row }) => (
      <div>
        {row.original.email || '—'}
        <div className="text-caption text-ink-3">{row.original.phone || '—'}</div>
      </div>
    ),
  },
  {
    id: 'owner',
    header: 'Sale phụ trách',
    cell: ({ row }) =>
      row.original.owner ? row.original.owner.fullName : <span className="text-ink-3">Chưa phân công</span>,
  },
  {
    id: 'usage',
    header: 'Sử dụng',
    cell: ({ row }) =>
      partnerUsage(row.original)
        ? `${row.original.quotationCount} báo giá · ${row.original.requestCount} yêu cầu`
        : 'Chưa liên kết',
  },
];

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
  const navigate = useNavigate();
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
      {!query.isError && (
        <DataTable
          columns={columns}
          data={query.data?.data}
          isLoading={query.isPending}
          getRowId={(p) => String(p.id)}
          onRowClick={(p) => navigate(`/partners/${p.id}`)}
          caption="Danh sách đối tác đại lý"
          empty={
            <EmptyState
              icon={Handshake}
              title="Chưa có đối tác phù hợp"
              description="Thay đổi bộ lọc hoặc thêm đại lý đầu tiên."
            />
          }
          serverPagination={{
            page,
            pageSize,
            total: query.data?.meta.total ?? 0,
            onChange: (next, size) =>
              setParams((old) => {
                const p = new URLSearchParams(old);
                p.set('page', String(next));
                p.set('pageSize', String(size));
                return p;
              }),
          }}
        />
      )}
      {adding && <PartnerFormDialog close={() => setAdding(false)} />}
    </div>
  );
}
