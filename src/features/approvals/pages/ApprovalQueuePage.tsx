import { CircleCheck, ClipboardCheck, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { FilterBar, useFilterBarSearch } from '@/components/common/FilterBar';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  DEPARTMENT_LABELS,
  DEPARTMENT_SERVICE_TYPES,
  filterServiceTypes,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_ORDER,
  departmentOfServiceType,
} from '@/lib/labels';
import { editableServiceTypes } from '@/lib/permissions';
import type { Department, ServiceType } from '@/types/common';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isVisaTransport } from '@/features/group-operations/role-access';
import { TransportPricingWorkspace } from '@/features/transport-pricing/TransportPricingWorkspace';
import { queueColumns } from '../components/queue-columns';
import { useApprovalQueue } from '../hooks/use-approvals';
import { QuoteApprovalTable } from '@/features/quotes/components/approval/QuoteApprovalQueue';
import { usePendingQuoteApprovals } from '@/features/quotes/hooks/use-quotation-approval';

const ALL = 'all';
const DEFAULTS = { q: '', dept: ALL, type: ALL };

/** Hàng đợi duyệt (S14): Quản lý chỉ thấy bảng của bộ phận mình; Tổng quản thấy tất cả. */
export function ApprovalQueuePage() {
  const { user } = usePermissions();
  return isVisaTransport(user) ? (
    <TransportPricingWorkspace section="approvals">
      <ApprovalQueueContent transportOnly />
    </TransportPricingWorkspace>
  ) : (
    <ApprovalQueueContent />
  );
}
function ApprovalQueueContent({ transportOnly = false }: { transportOnly?: boolean }) {
  const navigate = useNavigate();
  const { user } = usePermissions();
  const scoped = transportOnly ? (['vehicle'] as ServiceType[]) : user ? editableServiceTypes(user) : null;
  const queue = useApprovalQueue(scoped ? { serviceTypes: scoped } : {});
  const { values, setFilter, clear, isFiltered } = useUrlFilters(DEFAULTS);
  const [searchInput, setSearchInput] = useFilterBarSearch(values.q, (next) => setFilter('q', next));
  const [nowMs] = useState(() => Date.now());
  const columns = useMemo(() => queueColumns(nowMs), [nowMs]);
  const types = scoped ?? SERVICE_TYPE_ORDER;
  const q = values.q.trim().toLowerCase();
  const rows = (queue.data ?? [])
    .filter((r) => !transportOnly || r.sheet.serviceType === 'vehicle')
    .filter(
      (r) =>
        transportOnly || values.dept === ALL || departmentOfServiceType(r.sheet.serviceType) === values.dept,
    )
    .filter((r) => transportOnly || values.type === ALL || r.sheet.serviceType === values.type)
    .filter((r) => !q || `${r.supplierName} ${r.contractCode}`.toLowerCase().includes(q));
  const deptChip =
    scoped && user?.department ? [`Bộ phận: ${DEPARTMENT_LABELS[user.department]}`] : undefined;
  // Tổng quản (quyền duyệt báo giá): tách "Bảng giá" và "Báo giá" thành 2 tab, tab đang mở giữ trên URL.
  const quotes = usePendingQuoteApprovals();
  const showQuoteTab = quotes.enabled && !transportOnly;
  const [params, setParams] = useSearchParams();
  const tab = showQuoteTab && params.get('tab') === 'quotes' ? 'quotes' : 'sheets';
  const setTab = (next: string) =>
    setParams(
      (prev) => {
        const out = new URLSearchParams(prev);
        if (next === 'quotes') out.set('tab', 'quotes');
        else out.delete('tab');
        return out;
      },
      { replace: true },
    );

  const sheets = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterBar
          search={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm NCC hoặc mã HĐ"
          lockedChips={deptChip}
          isFiltered={isFiltered}
          onClear={clear}
          className="flex-1"
        >
          {!scoped && (
            <Select value={values.dept} onValueChange={(v) => setFilter('dept', v)}>
              <SelectTrigger aria-label="Bộ phận" className="min-w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Bộ phận: Tất cả</SelectItem>
                {(Object.keys(DEPARTMENT_SERVICE_TYPES) as Department[]).map((d) => (
                  <SelectItem key={d} value={d}>
                    Bộ phận: {DEPARTMENT_LABELS[d]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {types.length > 1 && (
            <Select value={values.type} onValueChange={(v) => setFilter('type', v)}>
              <SelectTrigger aria-label="Loại dịch vụ" className="min-w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Loại: Tất cả</SelectItem>
                {filterServiceTypes(types).map((t) => (
                  <SelectItem key={t} value={t}>
                    Loại: {SERVICE_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FilterBar>
        <span className="text-caption text-ink-3">{rows.length} bảng giá chờ duyệt</span>
      </div>
      {queue.isError && <Banner variant="danger" title="Chưa tải được hàng đợi duyệt — Thử lại" />}
      <DataTable
        caption="Hàng đợi bảng giá chờ duyệt"
        columns={columns}
        data={rows}
        isLoading={queue.isLoading}
        getRowId={(r) => r.sheet.id}
        onRowClick={(r) => navigate(`/approvals/${r.sheet.id}`)}
        empty={
          queue.data?.length === 0 ? (
            <EmptyState
              icon={CircleCheck}
              title="Không còn bảng giá nào chờ duyệt."
              description="Bảng mới gửi duyệt sẽ hiện ở đây và trên chuông thông báo."
            />
          ) : (
            <EmptyState
              title="Không có kết quả với bộ lọc này"
              action={
                <Button variant="outline" onClick={clear}>
                  Xoá lọc
                </Button>
              }
            />
          )
        }
      />
      <p className="inline-flex items-center gap-1.5 text-caption text-ink-3">
        <Info aria-hidden className="size-3.5" />
        Cờ lệch: ô chênh &gt; 20% so với mùa trước hoặc offer cao hơn giá chung. Bấm "Mở duyệt" để đối chiếu
        cạnh hợp đồng PDF.
      </p>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      {!transportOnly && (
        <PageHeader
          title="Duyệt giá"
          description={showQuoteTab ? 'Bảng giá và báo giá chờ duyệt' : 'Bảng giá chờ duyệt'}
        />
      )}
      {showQuoteTab ? (
        <Tabs value={tab} onValueChange={setTab} className="gap-4">
          <div className="border-b border-rule">
            <TabsList variant="line" aria-label="Loại chờ duyệt" className="h-9">
              <TabTrigger value="sheets" label="Bảng giá" count={queue.data?.length} />
              <TabTrigger
                value="quotes"
                label="Báo giá"
                count={quotes.isLoading ? undefined : quotes.rows.length}
              />
            </TabsList>
          </div>
          <TabsContent value="sheets" className="flex flex-col gap-4">
            {sheets}
          </TabsContent>
          <TabsContent value="quotes" className="flex flex-col gap-4">
            <QuoteTab {...quotes} />
          </TabsContent>
        </Tabs>
      ) : (
        sheets
      )}
    </div>
  );
}

function TabTrigger({ value, label, count }: { value: string; label: string; count?: number }) {
  return (
    <TabsTrigger value={value} className="group/tab gap-2 px-3">
      {label}
      {/* Cùng kiểu số đếm với tab Bảng giá (StatusTabs): còn việc chờ duyệt → tông "Chờ duyệt", 0 → xám. */}
      {count !== undefined && (
        <span
          className={cn(
            'rounded-sm px-1.5 text-caption tabular-nums',
            count > 0 ? 'bg-gold-wash text-gold-ink' : 'bg-sheet-2 text-ink-3',
          )}
        >
          {count}
        </span>
      )}
    </TabsTrigger>
  );
}

/** Tab "Báo giá": báo giá Sale gửi Tổng quản duyệt trước khi gửi khách (duyệt báo giá tùy chọn). */
function QuoteTab({ rows, isLoading, error }: ReturnType<typeof usePendingQuoteApprovals>) {
  if (error)
    return <Banner variant="danger" title="Chưa tải được báo giá chờ duyệt" detail={error.message} />;
  if (!isLoading && rows.length === 0)
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Không còn báo giá nào chờ duyệt."
        description="Báo giá Sale gửi duyệt sẽ hiện ở đây và trên chuông thông báo."
      />
    );
  return (
    <>
      <span className="self-end text-caption text-ink-3">{rows.length} báo giá chờ duyệt</span>
      <div className="overflow-hidden rounded-xl border border-rule bg-sheet shadow-card">
        <QuoteApprovalTable rows={rows} />
      </div>
    </>
  );
}
