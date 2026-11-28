import { useMemo } from 'react';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { QuoteListFilters } from '@/features/quotes/components/QuoteList/QuoteListFilters';
import { QuoteViewToggle } from '@/features/quotes/components/QuoteList/QuoteViewToggle';
import { GroupBoard } from './GroupBoard';
import { GroupStatusTabs } from './GroupStatusTabs';
import { groupColumns } from './group-columns';
import { countGroupsByStatus, groupPartnerOptions, matchesGroupFilter } from './group-list';
import type { GroupStatus } from './group-status';
import type { Group } from './types';
import { useGroupListParams } from './use-group-list-params';

interface GroupListProps {
  groups: Group[] | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  onOpen: (id: number) => void;
  actorId: number;
  pending: boolean;
  changeStatus: (groupId: number, to: GroupStatus, reason?: string) => Promise<boolean>;
}

/**
 * Danh sách đoàn của Seller, cùng bố cục với danh sách báo giá: chế độ Danh sách / Bảng tiến trình,
 * tab trạng thái có số đếm, thanh lọc (tìm, khởi hành, đối tác) ghi lên URL; Kanban kéo thả đổi trạng thái.
 */
/** Danh sách / Bảng tiến trình — đặt ở hàng tiêu đề trang (cạnh "Làm mới"), như màn Báo giá. */
export function GroupViewToggle() {
  const { mode, update } = useGroupListParams();
  return (
    <QuoteViewToggle
      value={mode}
      onChange={(m) => update({ mode: m, ...(m === 'board' ? { status: 'all' } : {}) })}
    />
  );
}

export function GroupList({
  groups,
  isLoading,
  error,
  onRetry,
  onOpen,
  actorId,
  pending,
  changeStatus,
}: GroupListProps) {
  const { filter, tab, mode, update, clear, isFiltered } = useGroupListParams();
  const filtered = useMemo(() => groups?.filter((g) => matchesGroupFilter(g, filter)), [groups, filter]);
  const counts = useMemo(() => (filtered ? countGroupsByStatus(filtered) : undefined), [filtered]);
  const rows = useMemo(
    () => (tab === 'all' ? filtered : filtered?.filter((g) => g.status === tab)),
    [filtered, tab],
  );
  const partners = useMemo(() => groupPartnerOptions(groups ?? []), [groups]);
  const columns = useMemo(() => groupColumns({ showStatus: tab === 'all' }), [tab]);

  const filters = (
    <QuoteListFilters
      values={filter}
      partners={partners}
      isFiltered={isFiltered}
      onChange={update}
      onClear={clear}
      searchPlaceholder="Tìm theo tên đoàn, mã báo giá, đối tác, tour"
    />
  );
  const failed = error && (
    <Banner
      variant="danger"
      title="Chưa tải được danh sách đoàn"
      detail={error.message}
      action={
        <Button variant="outline" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      }
    />
  );
  const empty =
    (groups?.length ?? 0) === 0 ? (
      <EmptyState title="Chưa có đoàn nào." description="Đoàn được tạo tự động khi khách xác nhận báo giá." />
    ) : (
      <EmptyState
        title="Không có đoàn với bộ lọc này"
        action={
          isFiltered ? (
            <Button variant="outline" onClick={clear}>
              Xoá lọc
            </Button>
          ) : undefined
        }
      />
    );

  return (
    <div className="bbk-group-plain flex min-w-0 flex-col gap-4">
      {mode === 'board' ? (
        <>
          {filters}
          {failed || (
            <GroupBoard
              groups={filtered ?? []}
              onOpen={onOpen}
              canDrag={(g) => g.sellerId === actorId}
              pending={pending}
              changeStatus={changeStatus}
            />
          )}
        </>
      ) : (
        <GroupStatusTabs value={tab} counts={counts} onChange={(status) => update({ status })}>
          {failed || (
            <DataTable
              columns={columns}
              data={rows}
              isLoading={isLoading}
              getRowId={(g) => String(g.id)}
              onRowClick={(g) => onOpen(g.id)}
              initialSorting={[]}
              empty={empty}
              caption="Danh sách đoàn khách"
              density="comfort"
              toolbar={filters}
            />
          )}
        </GroupStatusTabs>
      )}
    </div>
  );
}
