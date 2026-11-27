import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { ClipboardList, Plus, Search, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, pageSizeFromParams } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { USE_MOCK } from '@/lib/config';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import { useTourRequestAccess, useTourRequests } from '../hooks/use-tour-requests';
import { TourRequestFormDialog } from '../components/TourRequestFormDialog';
import { PasteRequestDialog } from '../components/PasteRequestDialog';
import type { ParseResult } from '../services/tour-request-ai.types';
import type { TourRequest } from '../services/tour-requests.types';
import { TourRequestError } from '../components/TourRequestError';
import s from '../components/TourRequestUi.module.css';

/** Cột bảng yêu cầu tour — dùng DataTable chung để khung, lề, chiều cao dòng giống các danh sách khác. */
const columns: ColumnDef<TourRequest, unknown>[] = [
  {
    id: 'code',
    header: 'Mã / đối tác',
    meta: { className: 'min-w-72' },
    cell: ({ row }) => (
      <div className="min-w-0">
        <code className="num text-ink-2">{row.original.requestCode}</code>
        <Link
          to={`/tour-requests/${row.original.id}`}
          title={row.original.partnerName}
          className="block max-w-[28rem] truncate font-medium text-primary-ink underline-offset-2 hover:underline"
        >
          {row.original.partnerName}
        </Link>
      </div>
    ),
  },
  {
    id: 'startDate',
    header: 'Khởi hành dự kiến',
    cell: ({ row }) => (
      <span className="num">{row.original.startDate ? formatDate(row.original.startDate) : '—'}</span>
    ),
  },
  {
    id: 'guests',
    header: 'Số khách',
    cell: ({ row }) => (
      <div className="whitespace-nowrap">
        <span className="num">{formatNumber(row.original.guestCount)}</span> khách
        <div className="text-caption text-ink-3">
          {formatNumber(row.original.adultCount ?? 0)} NL · {formatNumber(row.original.childCount ?? 0)} TE
        </div>
      </div>
    ),
  },
  {
    id: 'tours',
    header: 'Đã lập tour',
    cell: ({ row }) => (row.original.tourCount ? `${row.original.tourCount} tour` : 'Chưa lập'),
  },
  {
    id: 'createdAt',
    header: 'Ghi nhận lúc',
    cell: ({ row }) => (
      <span className="num whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span>
    ),
  },
  {
    id: 'open',
    header: () => <span className="sr-only">Mở</span>,
    meta: { align: 'right' },
    cell: ({ row }) => (
      <Button variant="link" size="sm" asChild>
        <Link to={`/tour-requests/${row.original.id}`}>Xem →</Link>
      </Button>
    ),
  },
];

export function TourRequestListPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = pageSizeFromParams(params);
  const query = useTourRequests({ search: params.get('q') ?? '', page, pageSize });
  const { canWrite } = useTourRequestAccess();
  const [adding, setAdding] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [source, setSource] = useState<{ text: string; parsed: ParseResult }>();
  const navigate = useNavigate();
  const empty = useMemo(
    () => (
      <EmptyState
        icon={ClipboardList}
        title="Chưa có yêu cầu tour phù hợp"
        description="Thay đổi bộ lọc hoặc ghi nhận yêu cầu đầu tiên."
      />
    ),
    [],
  );
  if (USE_MOCK)
    return (
      <Banner
        variant="info"
        title="Yêu cầu tour dùng dữ liệu DB"
        detail="Thoát chế độ demo báo giá và đăng nhập tài khoản API để sử dụng."
      />
    );
  const changePage = (next: number, size: number) =>
    setParams((old) => {
      const p = new URLSearchParams(old);
      if (size !== pageSize) {
        p.set('pageSize', String(size));
        p.delete('page');
      } else p.set('page', String(next));
      return p;
    });
  const filters = (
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
        <span className="sr-only">Tìm yêu cầu</span>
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
  );
  return (
    <div className={s.page}>
      <PageHeader
        title="Yêu cầu tour"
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
      <TourRequestError error={query.error} retry={() => void query.refetch()} />
      {!query.isError && (
        <DataTable
          caption="Danh sách yêu cầu tour"
          density="comfort"
          toolbar={filters}
          columns={columns}
          data={query.data?.data}
          isLoading={query.isPending}
          getRowId={(r) => String(r.id)}
          onRowClick={(r) => navigate(`/tour-requests/${r.id}`)}
          empty={empty}
          serverPagination={{
            page,
            pageSize,
            total: query.data?.meta.total ?? 0,
            onChange: changePage,
          }}
        />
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
