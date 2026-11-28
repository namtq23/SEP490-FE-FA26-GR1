import { useEffect, useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { ROLE_LABELS } from '@/lib/labels';
import type { Id } from '@/types/common';
import { useSaveUserPermissions, useUserPermissions } from '../../hooks/use-user-permissions';
import { ADMIN_ROLE_CODE, type PermissionDef } from '../../services/role-permission.types';
import type { UserWithOverrides } from '../../services/user-permission.types';
import type { User } from '../../services/user.types';
import {
  describeOverrideChange,
  draftToOverrides,
  overrideChanges,
  toDraft,
  toggleDraft,
  type UserPermissionDraft,
} from '../../utils/user-permission-draft';
import { UserOverrideList } from './UserOverrideList';
import { UserPermissionTable } from './UserPermissionTable';
import { UserPicker } from './UserPicker';

interface SelectedUser {
  id: Id;
  name: string;
  employeeCode?: string;
  roleLabel: string;
  isAdmin: boolean;
}

const fromUser = (u: User): SelectedUser => ({
  id: u.id,
  name: u.name,
  employeeCode: u.employeeCode,
  roleLabel: ROLE_LABELS[u.role],
  isAdmin: u.role === 'admin',
});

const fromOverrideRow = (u: UserWithOverrides): SelectedUser => ({
  id: u.id,
  name: u.name,
  employeeCode: u.employeeCode,
  roleLabel: u.roles.map((r) => r.name).join(', ') || '—',
  isAdmin: u.roles.some((r) => r.code === ADMIN_ROLE_CODE),
});

interface UserPermissionPanelProps {
  permissions: PermissionDef[];
  readOnly: boolean;
  /** Số quyền riêng đã đổi chưa lưu (trang dùng để chặn rời trang). */
  onDirtyChange: (count: number) => void;
}

/** Vai trò & quyền › Theo người dùng: chọn một user, cho thêm / bớt quyền so với vai trò. */
export function UserPermissionPanel({ permissions, readOnly, onDirtyChange }: UserPermissionPanelProps) {
  const { user: me } = useAuth();
  const [selected, setSelected] = useState<SelectedUser | null>(null);
  const [pending, setPending] = useState<SelectedUser | null>(null);
  const [draft, setDraft] = useState<UserPermissionDraft | null>(null);
  const [confirm, setConfirm] = useState(false);
  const query = useUserPermissions(selected?.id ?? null);
  const save = useSaveUserPermissions();

  const data = query.data && query.data.userId === selected?.id ? query.data : undefined;
  useEffect(() => {
    if (data && !draft) setDraft(toDraft(data.overrides));
  }, [data, draft]);

  const saved = useMemo(() => toDraft(data?.overrides ?? []), [data]);
  const changes = useMemo(() => (data && draft ? overrideChanges(data.overrides, draft) : []), [data, draft]);
  useEffect(() => onDirtyChange(changes.length), [changes.length, onDirtyChange]);

  const lockedAdmin = !!selected?.isAdmin && selected.id !== me?.id;
  const disabled = readOnly || lockedAdmin || save.isPending;
  const nameOf = (code: string) => permissions.find((p) => p.code === code)?.name ?? code;

  const select = (next: SelectedUser) => {
    if (next.id === selected?.id) return;
    if (changes.length > 0) return setPending(next);
    setSelected(next);
    setDraft(null);
  };

  return (
    <div className="grid gap-section-gap lg:grid-cols-[minmax(260px,320px)_1fr]">
      <aside className="flex flex-col gap-5">
        <UserPicker selectedId={selected?.id ?? null} onSelect={(u) => select(fromUser(u))} />
        <UserOverrideList selectedId={selected?.id ?? null} onSelect={(u) => select(fromOverrideRow(u))} />
      </aside>

      <section aria-label="Quyền của người dùng đã chọn" className="flex min-w-0 flex-col gap-3">
        {!selected ? (
          <p className="rounded-xl border border-dashed border-rule px-6 py-12 text-center text-table text-ink-3">
            Chọn một người dùng ở bên trái để xem quyền từ vai trò và cho thêm / bớt quyền riêng.
          </p>
        ) : (
          <>
            {/* Tên + dòng vai trò cùng hàng với các nút (căn trên), không bị đẩy lệch lên. */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-title text-ink">{selected.name}</h3>
                <p className="text-caption text-ink-3">
                  Vai trò: {selected.roleLabel}
                  {data && ` · ${data.overrides.length} quyền riêng đang áp dụng`}
                </p>
              </div>
              {!readOnly && !lockedAdmin && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setDraft(saved)}
                    disabled={!changes.length || save.isPending}
                  >
                    Huỷ thay đổi
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setDraft({})}
                    disabled={!draft || Object.keys(draft).length === 0 || save.isPending}
                  >
                    Về đúng vai trò
                  </Button>
                  <Button onClick={() => setConfirm(true)} disabled={!changes.length || save.isPending}>
                    Lưu quyền riêng{changes.length > 0 && ` (${changes.length})`}
                  </Button>
                </div>
              )}
            </div>
            {lockedAdmin && (
              <Banner
                variant="info"
                title="Không đổi được quyền của quản trị viên khác"
                detail="Quyền của Quản trị chỉ xem ở đây; muốn đổi, người đó tự đặt hoặc đổi vai trò."
              />
            )}
            {query.error ? (
              <Banner
                variant="danger"
                title="Chưa tải được quyền của người dùng"
                detail={query.error.message}
                action={
                  <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                    Thử lại
                  </Button>
                }
              />
            ) : !data || !draft ? (
              <Skeleton className="h-[480px] w-full" aria-label="Đang tải quyền của người dùng" />
            ) : (
              <UserPermissionTable
                permissions={permissions}
                rolePermissions={data.rolePermissions}
                saved={saved}
                draft={draft}
                disabled={disabled}
                onToggle={(code, checked) =>
                  setDraft((d) => (d ? toggleDraft(d, data.rolePermissions, code, checked) : d))
                }
                onReset={(code) =>
                  setDraft((d) => {
                    if (!d) return d;
                    const { [code]: _removed, ...rest } = d;
                    return rest;
                  })
                }
              />
            )}
          </>
        )}
      </section>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Lưu ${changes.length} thay đổi quyền riêng của ${selected?.name ?? ''}?`}
        description="Chỉ áp dụng cho người này, có hiệu lực từ lần gọi tiếp theo. Mỗi thay đổi được ghi vào Nhật ký."
        confirmLabel="Lưu quyền riêng"
        pending={save.isPending}
        onConfirm={() =>
          selected &&
          draft &&
          save.mutate(
            { id: selected.id, name: selected.name, overrides: draftToOverrides(draft) },
            {
              onSuccess: (res) => {
                setDraft(toDraft(res.overrides));
                setConfirm(false);
              },
            },
          )
        }
      >
        <ul className="grid gap-1 rounded-md border border-rule bg-sheet-2 p-3 text-caption text-ink">
          {changes.map((c) => (
            <li key={c.code}>{describeOverrideChange(c, nameOf(c.code))}</li>
          ))}
        </ul>
      </ConfirmDialog>
      <ConfirmDialog
        open={!!pending}
        onOpenChange={(open) => !open && setPending(null)}
        title="Bỏ thay đổi chưa lưu?"
        description={`${changes.length} quyền riêng của ${selected?.name ?? ''} đã đổi nhưng chưa lưu.`}
        cancelLabel="Ở lại"
        confirmLabel="Bỏ thay đổi"
        destructive
        onConfirm={() => {
          setSelected(pending);
          setDraft(null);
          setPending(null);
        }}
      />
    </div>
  );
}
