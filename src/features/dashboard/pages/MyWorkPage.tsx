import { ListChecks, Plus, UserPlus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { today } from '@/lib/clock';
import { formatWeekdayDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { ReportPeriod } from '@/features/reports/services/report.types';
import { DailyQuote } from '../components/DailyQuote';
import { useMyWork } from '../hooks/use-my-work';
import type { MyWork } from '../services/dashboard.types';
import { ADMIN_TYPE_SCALE, AdminWorkView } from './roles/AdminWork';
import { HeadWorkView, ManagerWorkView } from './roles/ManagerHeadWork';
import { SellerWorkView, StaffWorkView } from './roles/SellerStaffWork';
import { SalesHeadWorkView } from './roles/SalesHeadWork';

/** Sale: số báo giá trong tháng — chỉ số duy nhất giữ lại, gộp vào dòng ngày thay cho hàng thẻ KPI. */
function QuoteCount({ work }: { work: Extract<MyWork, { role: 'seller' }> }) {
  const k = work.kpis.find((x) => x.key === 'quotes');
  if (!k || k.value === null) return null;
  return (
    <>
      {' · '}
      <Link to={k.link ?? '/quotes'} className="text-ink-2 hover:text-ink hover:underline">
        {k.value} {k.label.toLowerCase()}
      </Link>
    </>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
}

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: 'month', label: 'Tháng' },
  { value: 'quarter', label: 'Quý' },
  { value: 'year', label: 'Năm' },
];
const isPeriod = (v: string | null): v is ReportPeriod => PERIODS.some((p) => p.value === v);

function HeaderAction({
  work,
  period,
  onPeriod,
}: {
  work: MyWork | undefined;
  period: ReportPeriod;
  onPeriod: (p: ReportPeriod) => void;
}) {
  const { can } = usePermissions();
  if (work?.role === 'department_head')
    return (
      <div className="flex items-center gap-3">
        <ToggleGroup
          type="single"
          variant="outline"
          value={period}
          onValueChange={(v) => isPeriod(v) && onPeriod(v)}
          aria-label="Kỳ của chỉ số"
        >
          {PERIODS.map((p) => (
            <ToggleGroupItem key={p.value} value={p.value}>
              {p.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <span className="text-caption text-ink-3">{work.periodLabel}</span>
      </div>
    );
  const action =
    work?.role === 'seller' && can('quotes.edit')
      ? { to: '/quotes/new', label: 'Tạo báo giá', Icon: Plus }
      : work?.role === 'staff' && can('price_sheets.edit')
        ? { to: '/price-sheets/new', label: 'Tạo bảng giá', Icon: Plus }
        : work?.role === 'manager' && can('approvals.view')
          ? { to: '/approvals', label: 'Mở hàng đợi duyệt', Icon: ListChecks }
          : work?.role === 'admin' && can('admin.edit')
            ? { to: '/admin/users', label: 'Quản lý người dùng', Icon: UserPlus }
            : null;
  if (!action) return null;
  return (
    <Button asChild size="lg">
      <Link to={action.to}>
        <action.Icon aria-hidden />
        {action.label}
      </Link>
    </Button>
  );
}

function WorkSkeleton() {
  return (
    <div className="flex flex-col gap-section-gap" aria-busy="true" aria-label="Đang tải việc của bạn">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <div className="grid gap-section-gap xl:grid-cols-3">
        <div className="flex flex-col gap-2.5 xl:col-span-2">
          <Skeleton className="h-6 w-40" />
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

/** "Việc của tôi" (CAP-2, S02–S05): lời chào serif, KPI theo vai trò, thẻ việc sắp theo khẩn cấp. */
export function MyWorkPage() {
  const { user } = usePermissions();
  const [params, setParams] = useSearchParams();
  const raw = params.get('period');
  const period: ReportPeriod = isPeriod(raw) ? raw : 'month';
  const pageOf = (key: string) => {
    const n = Number(params.get(key) ?? 1);
    return Number.isSafeInteger(n) && n > 0 && n <= 100000 ? n : 1;
  };
  const work = useMyWork(
    period,
    user?.role === 'seller'
      ? {
          draftPage: pageOf('draftPage'),
          waitingPage: pageOf('waitingPage'),
          pendingPage: pageOf('pendingPage'),
          rulePage: pageOf('rulePage'),
        }
      : {},
  );
  const data = work.data;
  const setPeriod = (p: ReportPeriod) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (p === 'month') next.delete('period');
        else next.set('period', p);
        return next;
      },
      { replace: true },
    );

  return (
    <div className={cn('flex flex-col gap-section-gap', data?.role === 'admin' && ADMIN_TYPE_SCALE)}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-display text-ink">
            {greeting()}, {user?.shortName}
          </h1>
          <p className="mt-1 text-caption text-ink-3">
            {formatWeekdayDate(today())}
            {data && data.role !== 'none' && data.subtitle ? ` · ${data.subtitle}` : ''}
            {data?.role === 'seller' && <QuoteCount work={data} />}
          </p>
        </div>
        <HeaderAction work={data} period={period} onPeriod={setPeriod} />
      </header>

      <DailyQuote />

      {work.isError && (
        <Banner
          variant="danger"
          title="Chưa tải được việc của bạn"
          detail="Dữ liệu vẫn giữ nguyên — thử tải lại."
          action={
            <Button variant="outline" size="sm" onClick={() => work.refetch()}>
              Thử lại
            </Button>
          }
        />
      )}
      {work.isLoading && <WorkSkeleton />}
      {data?.role === 'seller' && <SellerWorkView work={data} />}
      {data?.role === 'staff' && <StaffWorkView work={data} />}
      {data?.role === 'manager' && <ManagerWorkView work={data} />}
      {data?.role === 'department_head' && <HeadWorkView work={data} />}
      {data?.role === 'sales_head' && <SalesHeadWorkView work={data} />}
      {data?.role === 'admin' && <AdminWorkView work={data} />}
    </div>
  );
}
