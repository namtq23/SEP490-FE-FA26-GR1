import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { AdminTabs } from '../components/AdminTabs';
import { userColumns } from '../components/users/user-columns';
import { USER_FILTER_DEFAULTS } from '../components/users/user-filter-defaults';
import { UserFilters } from '../components/users/UserFilters';
import { UserSheet } from '../components/users/UserSheet';
import { useDeleteUser, useSetUserStatus, useUsers } from '../hooks/use-admin';
import type { User, UserStatus } from '../services/user.types';

const PAGE_SIZE = 25;
const DEBOUNCE_MS = 300;

const CONSEQUENCE: Record<Exclude<UserStatus, 'active'>, { title: string; detail: (u: User) => string }> = {
  locked: {
    title: 'Khoá tài khoản',
    detail: (u) =>
      `${u.shortName} sẽ không đăng nhập được; thẻ ở trang đăng nhập hiện mờ. Mở khoá để khôi phục.`,
  },
  inactive: {
    title: 'Ngưng hoạt động',
    detail: (u) =>
      `${u.shortName} sẽ không đăng nhập được và bị ẩn khỏi bộ chọn người. Dữ liệu đã tạo vẫn giữ nguyên.`,
  },
};

/** S26 — Quản trị › Người dùng: bảng + Sheet tạo/sửa + khoá/mở khoá (không khoá được quản trị viên cuối). */
export function UsersPage() {
  const { user: me } = usePermissions();
  const setStatus = useSetUserStatus();
  const remove = useDeleteUser();
  const { values, setFilter, clear, isFiltered } = useUrlFilters(USER_FILTER_DEFAULTS);
  const [sheet, setSheet] = useState<{ open: boolean; user?: User }>({ open: false });
  const [confirm, setConfirm] = useState<{ user: User; status: Exclude<UserStatus, 'active'> } | null>(null);
  const [toDelete, setToDelete] = useState<User | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  /** Debounce giá trị tìm kiếm trước khi gọi API (tránh gọi quá nhiều lần khi người dùng đang gõ). */
  const [debouncedQ, setDebouncedQ] = useState(values.q);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(values.q), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [values.q]);

  const users = useUsers({
    q: debouncedQ,
    dept: values.dept,
    role: values.role,
    status: values.status,
    page: pageIndex + 1,
    pageSize: PAGE_SIZE,
  });

  const columns = useMemo(
    () =>
      userColumns({
        users: users.data?.data ?? [],
        currentUserId: me?.id,
        onEdit: (user) => setSheet({ open: true, user }),
        onStatus: (user, status) =>
          status === 'active' ? setStatus.mutate({ id: user.id, status }) : setConfirm({ user, status }),
        onDelete: (user) => setToDelete(user),
      }),
    [users.data, me?.id, setStatus],
  );

  const total = users.data?.meta?.total ?? 0;
  const departments = new Set(users.data?.data?.map((u) => u.department).filter(Boolean)).size;
  const addButton = (
    <Button onClick={() => setSheet({ open: true })}>
      <Plus aria-hidden /> Thêm người dùng
    </Button>
  );

  const onPageChange = useCallback((next: number) => setPageIndex(next), []);

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Quản trị"
        description={users.data ? `Người dùng · ${total} người · ${departments} bộ phận giá` : 'Người dùng'}
        actions={addButton}
      />
      <AdminTabs />
      <div className="rounded-xl border border-rule bg-sheet p-3 shadow-card">
        <UserFilters values={values} onChange={setFilter} isFiltered={isFiltered} onClear={clear} />
      </div>
      {users.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được danh sách người dùng"
          detail={users.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void users.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={users.data?.data ?? []}
          totalCount={users.data?.meta?.total}
          pageIndex={pageIndex}
          onPageChange={onPageChange}
          pageSize={PAGE_SIZE}
          isLoading={users.isLoading}
          getRowId={(u) => u.id}
          onRowClick={(user) => setSheet({ open: true, user })}
          caption="Danh sách người dùng"
          empty={
            total === 0 ? (
              <EmptyState title="Chưa có người dùng nào." action={addButton} />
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
      )}
      <UserSheet
        open={sheet.open}
        user={sheet.user}
        users={users.data?.data ?? []}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
      />
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm ? `${CONSEQUENCE[confirm.status].title} ${confirm.user.name}?` : ''}
        description={confirm ? CONSEQUENCE[confirm.status].detail(confirm.user) : undefined}
        confirmLabel={confirm ? CONSEQUENCE[confirm.status].title : ''}
        destructive
        pending={setStatus.isPending}
        onConfirm={() =>
          confirm &&
          setStatus.mutate(
            { id: confirm.user.id, status: confirm.status },
            { onSettled: () => setConfirm(null) },
          )
        }
      />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={toDelete ? `Xoá vĩnh viễn ${toDelete.name}?` : ''}
        description={
          toDelete
            ? `${toDelete.shortName} sẽ bị xoá vĩnh viễn khỏi hệ thống; không thể khôi phục dữ liệu liên quan.`
            : undefined
        }
        confirmLabel="Xoá vĩnh viễn"
        destructive
        pending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </div>
  );
}
