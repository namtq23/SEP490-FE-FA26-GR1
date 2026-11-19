import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AdminTabs } from '../components/AdminTabs';
import { AUDIT_FILTER_DEFAULTS } from '../components/audit/audit-filter-defaults';
import { AuditFilters } from '../components/audit/AuditFilters';
import { AuditTable } from '../components/audit/AuditTable';
import { useAuditLogPage, useUsers } from '../hooks/use-admin';
import type { AuditFilter } from '../services/admin.service';
import type { AuditArea, AuditResult } from '../services/audit.types';

const PAGE_SIZE = 25;

/** S28 — Quản trị › Nhật ký: chỉ đọc; lọc theo người, khu vực, thời gian, kết quả; nhóm theo ngày. */
export function AuditLogPage() {
  const { values, setFilter, clear, isFiltered } = useUrlFilters(AUDIT_FILTER_DEFAULTS);
  const filter = useMemo<AuditFilter>(
    () => ({
      actorId: values.actor === 'all' ? undefined : values.actor,
      area: values.area === 'all' ? undefined : (values.area as AuditArea),
      from: values.from || undefined,
      to: values.to || undefined,
      result: values.result === 'all' ? undefined : (values.result as AuditResult),
    }),
    [values],
  );
  const users = useUsers();
  const userMap = useMemo(() => new Map((users.data?.data ?? []).map((u) => [u.id, u])), [users.data?.data]);
  const [page, setPage] = useState(0);
  const [lastFilter, setLastFilter] = useState(filter);
  if (lastFilter !== filter) {
    setLastFilter(filter);
    setPage(0);
  }

  // Phân trang phía server (issue #19): mỗi trang chỉ tải PAGE_SIZE dòng, xem được toàn bộ lịch sử.
  const logs = useAuditLogPage(filter, page + 1, PAGE_SIZE);
  const total = logs.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const rows = logs.data?.data ?? [];

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader title="Quản trị" description="Nhật ký · chỉ đọc · ghi mọi thay đổi dữ liệu và quyền" />
      <AdminTabs />
      <div className="rounded-xl border border-rule bg-sheet p-3 shadow-card">
        <AuditFilters
          values={values}
          users={users.data?.data ?? []}
          onChange={setFilter}
          isFiltered={isFiltered}
          onClear={clear}
        />
      </div>
      {logs.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được nhật ký"
          detail={logs.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void logs.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : logs.isLoading ? (
        <div className="grid gap-2" aria-busy="true" aria-label="Đang tải nhật ký">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : total === 0 ? (
        <EmptyState
          icon={History}
          title={isFiltered ? 'Không có kết quả với bộ lọc này' : 'Chưa có thay đổi nào được ghi.'}
          action={
            isFiltered ? (
              <Button variant="outline" onClick={clear}>
                Xoá lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <AuditTable logs={rows} users={userMap} />
          <nav
            aria-label="Phân trang nhật ký"
            className="flex items-center justify-between gap-2 text-caption text-ink-3"
          >
            <span>
              Hiển thị {current * PAGE_SIZE + 1}–{Math.min(total, (current + 1) * PAGE_SIZE)} / {total} mục
            </span>
            <div className="flex items-center gap-2">
              <span>
                Trang {current + 1}/{pages}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
                aria-label="Trang trước"
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={current >= pages - 1}
                onClick={() => setPage(current + 1)}
                aria-label="Trang sau"
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
