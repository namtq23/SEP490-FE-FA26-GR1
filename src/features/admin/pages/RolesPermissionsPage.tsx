import { Lock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBlocker } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { AdminTabs } from '../components/AdminTabs';
import { RolePermissionTable } from '../components/roles/RolePermissionTable';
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
 */
export function RolesPermissionsPage() {
  const query = useRolePermissions();
  const save = useSaveRolePermissions();
  const { can } = usePermissions();
  const readOnly = !can('admin.edit');
  const [draft, setDraft] = useState<RolePermissionDraft | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (query.data && !draft) setDraft(toDraft(query.data.roles));
  }, [query.data, draft]);

  const roles = useMemo(() => query.data?.roles ?? [], [query.data]);
  const changes = useMemo(() => (draft ? draftChanges(roles, draft) : []), [roles, draft]);
  const cellCount = useMemo(() => (draft ? changedCellCount(roles, draft) : 0), [roles, draft]);
  const blocker = useBlocker(changes.length > 0 && !save.isPending);
  const reset = () => setDraft(toDraft(roles));

  const actions = readOnly ? undefined : (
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
        description="Vai trò & quyền · tick để gán quyền cho vai trò; người thuộc vai trò nhận quyền mới ở lần gọi tiếp theo"
        actions={actions}
      />
      <AdminTabs />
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
        Một người có thể có nhiều vai trò; quyền của họ là hợp các vai trò. Muốn cấp thêm quyền cho một người,
        gán thêm vai trò ở tab Người dùng ·{' '}
        <span className="rounded-sm border border-gold bg-gold-wash px-1 text-gold-ink">ô vàng</span> = Đã
        đổi, chưa lưu · <Lock aria-hidden className="inline size-3.5" /> = Không đổi được (vai trò Quản trị)
      </p>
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
        description={`${cellCount} ô quyền đã đổi nhưng chưa lưu.`}
        cancelLabel="Ở lại"
        confirmLabel="Bỏ thay đổi"
        destructive
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  );
}
