import { Lock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBlocker, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { AdminTabs } from '../components/AdminTabs';
import { RolePermissionTable } from '../components/roles/RolePermissionTable';
import { UserPermissionPanel } from '../components/roles/UserPermissionPanel';
import { useRolePermissions, useSaveRolePermissions } from '../hooks/use-admin';
import {
  changedCellCount,
  describeRoleChange,
  draftChanges,
  toDraft,
  toggleCode,
  type RolePermissionDraft,
} from '../utils/role-permission-draft';

/**
 * S27 — Quản trị › Vai trò & quyền (UC-10 xem, UC-11 cập nhật bộ quyền của vai trò).
 * Dùng mô hình quyền của BE (role × permission code). Mỗi thay đổi được ghi audit_log ở BE.
 * Tab "Theo người dùng" (`?view=users`): quyền riêng cho thêm / bớt của từng người, ngoài quyền vai trò.
 */
type View = 'roles' | 'users';
export function RolesPermissionsPage() {
  const query = useRolePermissions();
  const save = useSaveRolePermissions();
  const { can } = usePermissions();
  const readOnly = !can('admin.edit');
  const [draft, setDraft] = useState<RolePermissionDraft | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [userDirty, setUserDirty] = useState(0);
  const [params, setParams] = useSearchParams();
  const view: View = params.get('view') === 'users' ? 'users' : 'roles';
  const setView = (v: View) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (v === 'users') next.set('view', 'users');
        else next.delete('view');
        return next;
      },
      { replace: true },
    );

  useEffect(() => {
    if (query.data && !draft) setDraft(toDraft(query.data.roles));
  }, [query.data, draft]);

  const roles = useMemo(() => query.data?.roles ?? [], [query.data]);
  const changes = useMemo(() => (draft ? draftChanges(roles, draft) : []), [roles, draft]);
  const cellCount = useMemo(() => (draft ? changedCellCount(roles, draft) : 0), [roles, draft]);
  const blocker = useBlocker((changes.length > 0 || userDirty > 0) && !save.isPending);
  const reset = () => setDraft(toDraft(roles));

  const actions =
    readOnly || view !== 'roles' ? undefined : (
      <>
        <Button variant="outline" onClick={reset} disabled={!changes.length}>
          Huỷ thay đổi
        </Button>
        <Button
          onClick={() => setConfirm(true)}
          disabled={!changes.length}
          aria-label={cellCount ? `Lưu ${cellCount} thay đổi` : 'Lưu thay đổi'}
        >
          Lưu thay đổi
          {cellCount > 0 && (
            <span className="ml-1 rounded-sm bg-on-primary px-1.5 font-mono text-mono text-primary-ink">
              {cellCount}
            </span>
          )}
        </Button>
      </>
    );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Quản trị"
        description="Vai trò & quyền · gán quyền cho vai trò, hoặc cho thêm / bớt quyền riêng của từng người; có hiệu lực ở lần gọi tiếp theo"
        actions={actions}
      />
      <AdminTabs />
      <Tabs value={view} onValueChange={(v) => setView(v as View)} className="gap-5">
        <TabsList
          variant="line"
          aria-label="Cách xem quyền"
          className="h-auto w-full justify-start gap-4 rounded-none border-b border-rule-strong p-0"
        >
          <TabsTrigger value="roles" className="h-10 flex-none rounded-none px-1 text-body">
            Theo vai trò
          </TabsTrigger>
          <TabsTrigger value="users" className="h-10 flex-none rounded-none px-1 text-body">
            Theo người dùng
          </TabsTrigger>
        </TabsList>
        {/* forceMount: giữ bản nháp của tab kia khi chuyển tab. */}
        <TabsContent
          value="roles"
          forceMount
          className="flex flex-col gap-section-gap data-[state=inactive]:hidden"
        >
          {query.error ? (
            <Banner
              variant="danger"
              title="Chưa tải được vai trò & quyền"
              detail={query.error.message}
              action={
                <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                  Thử lại
                </Button>
              }
            />
          ) : !query.data || !draft ? (
            <Skeleton className="h-[560px] w-full" aria-label="Đang tải vai trò & quyền" />
          ) : (
            <RolePermissionTable
              roles={roles}
              permissions={query.data.permissions}
              draft={draft}
              disabled={readOnly || save.isPending}
              onToggle={(roleId, code, checked) =>
                setDraft((d) => (d ? { ...d, [roleId]: toggleCode(d[roleId] ?? [], code, checked) } : d))
              }
            />
          )}
          <p className="rounded-md border border-rule bg-sheet px-4 py-3 text-caption text-ink-2">
            Một người có thể có nhiều vai trò; quyền của họ là hợp các vai trò. Muốn cho thêm hoặc bớt quyền
            của riêng một người, dùng tab Theo người dùng ·{' '}
            <span className="rounded-sm border border-gold bg-gold-wash px-1 text-gold-ink">ô vàng</span> = Đã
            đổi, chưa lưu · <Lock aria-hidden className="inline size-3.5" /> = Không đổi được (vai trò Quản
            trị)
          </p>
        </TabsContent>
        <TabsContent value="users" forceMount className="data-[state=inactive]:hidden">
          {query.data ? (
            <UserPermissionPanel
              permissions={query.data.permissions}
              readOnly={readOnly}
              onDirtyChange={setUserDirty}
            />
          ) : (
            !query.error && <Skeleton className="h-[480px] w-full" aria-label="Đang tải danh sách quyền" />
          )}
        </TabsContent>
      </Tabs>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Lưu ${cellCount} thay đổi quyền?`}
        description="Áp dụng cho mọi người thuộc các vai trò dưới đây. Mỗi thay đổi được ghi vào Nhật ký."
        confirmLabel="Lưu thay đổi"
        pending={save.isPending}
        onConfirm={() =>
          save.mutate(changes, {
            onSuccess: () => {
              setDraft(null);
              setConfirm(false);
            },
          })
        }
      >
        <ul className="grid gap-1 rounded-md border border-rule bg-sheet-2 p-3 font-mono text-caption text-ink">
          {changes.map((c) => {
            const role = roles.find((r) => r.id === c.roleId);
            return role ? <li key={c.roleId}>{describeRoleChange(role, c.permissions)}</li> : null;
          })}
        </ul>
      </ConfirmDialog>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Bỏ thay đổi chưa lưu?"
        description={[
          cellCount > 0 && `${cellCount} ô quyền vai trò`,
          userDirty > 0 && `${userDirty} quyền riêng của người dùng`,
        ]
          .filter(Boolean)
          .join(' và ')
          .concat(' đã đổi nhưng chưa lưu.')}
        cancelLabel="Ở lại"
        confirmLabel="Bỏ thay đổi"
        destructive
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  );
}
