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
import { USE_MOCK } from '@/lib/config';
import { useSegments } from '@/features/settings/hooks/use-catalog';
import { usePartners, usePartnerAccess } from '../hooks/use-partners';
import { PartnerFormDialog } from '../components/PartnerFormDialog';
import { PartnerError } from '../components/PartnerError';
import { partnerUsage, type Partner } from '../services/partners.types';
import s from '../components/PartnerUi.module.css';
import { partnerCountryName } from '../utils/partner-validation';

/** Cột danh sách đối tác — dùng DataTable chung để khung, lề, chiều cao dòng giống các danh sách khác. */
const FILTER_KEYS = ['q', 'country', 'segment'] as const;
/** Select gốc cùng khung với <Input> để hàng lọc thẳng hàng. */
const SELECT_CLASS =
  'h-8 w-full min-w-44 rounded-md border border-rule-strong bg-sheet px-2 text-base outline-none md:text-table focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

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
  const segmentId = Number(params.get('segment')) || undefined;
  const segments = useSegments();
  const segmentOptions = (segments.data ?? []).filter((v) => !v.disabled || Number(v.id) === segmentId);
  const query = usePartners({
    search: params.get('q') ?? '',
    country: params.get('country') ?? '',
    marketSegmentId: segmentId,
    page,
    pageSize,
  });
  const { canWrite } = usePartnerAccess();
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
        key={FILTER_KEYS.map((k) => params.get(k)).join('-')}
        className={s.filters}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const next = new URLSearchParams();
          for (const key of FILTER_KEYS) {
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
        <label className={s.field}>
          <span>Phân khúc thị trường</span>
          <select
            name="segment"
            aria-label="Lọc phân khúc thị trường"
            className={SELECT_CLASS}
            defaultValue={segmentId ? String(segmentId) : ''}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            <option value="">Tất cả phân khúc</option>
            {segmentOptions.map((v) => (
              <option key={v.id} value={v.id} title={v.countries.join(', ')}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline">
          <Search aria-hidden />
          Tìm kiếm
        </Button>
        {FILTER_KEYS.some((k) => params.has(k)) && (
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
