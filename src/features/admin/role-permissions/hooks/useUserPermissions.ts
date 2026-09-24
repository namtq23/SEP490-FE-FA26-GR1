import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Id } from '@/types/common';
import { userService, type User } from '@/features/admin/services/user.service';
import { rolePermissionService } from '../services/rolePermission.service';
import type { PermissionDefinition, RolePolicy, UserPermissionOverride } from '../services/rolePermission.types';

const sameIds = (left: string[], right: string[]) =>
  left.length === right.length && left.every((id) => right.includes(id));

/**
 * Giới hạn quyền cho từng người dùng: chỉ thu hồi bớt quyền của vai trò, không cấp thêm.
 * `roles` là bộ quyền vai trò đã lưu (không tính bản nháp chưa lưu ở chế độ vai trò).
 */
export function useUserPermissions(roles: RolePolicy[], permissions: PermissionDefinition[]) {
  const [users, setUsers] = useState<User[]>([]);
  const [overrides, setOverrides] = useState<UserPermissionOverride[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<Id | null>(null);
  const [drafts, setDrafts] = useState<Record<Id, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [userPage, nextOverrides] = await Promise.all([
        userService.listUsers({ page: 1, pageSize: 1000 }),
        rolePermissionService.listUserOverrides(),
      ]);
      setUsers(userPage.items);
      setOverrides(nextOverrides);
      setDrafts({});
      setSelectedUserId((current) => current ?? userPage.items[0]?.id ?? null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const rolePermissionsOf = useCallback(
    (user: User) => roles.find((item) => item.role === user.role)?.permissions ?? [],
    [roles],
  );

  // Bỏ các quyền đã thu hồi nhưng vai trò không còn nữa
  const savedRevokedOf = useCallback((user: User) => {
    const rolePermissions = rolePermissionsOf(user);
    const saved = overrides.find((item) => item.userId === user.id)?.revoked ?? [];
    return saved.filter((id) => rolePermissions.includes(id));
  }, [overrides, rolePermissionsOf]);

  const activeUser = users.find((item) => item.id === selectedUserId) ?? null;
  const rolePermissions = activeUser ? rolePermissionsOf(activeUser) : [];
  const savedRevoked = activeUser ? savedRevokedOf(activeUser) : [];
  const draftRevoked = (selectedUserId && drafts[selectedUserId]) || savedRevoked;
  const effectivePermissions = rolePermissions.filter((id) => !draftRevoked.includes(id));
  const locked = activeUser?.role === 'admin';
  const dirty = !!activeUser && !sameIds(draftRevoked, savedRevoked);

  const restrictedUserIds = useMemo(
    () => users.filter((user) => savedRevokedOf(user).length > 0).map((user) => user.id),
    [users, savedRevokedOf],
  );
  const dirtyUserIds = useMemo(
    () => users.filter((user) => drafts[user.id] && !sameIds(drafts[user.id], savedRevokedOf(user))).map((user) => user.id),
    [users, drafts, savedRevokedOf],
  );

  const setDraft = (revoked: string[]) => {
    if (!selectedUserId) return;
    setNotice('');
    setDrafts((current) => ({ ...current, [selectedUserId]: revoked }));
  };

  const togglePermission = (id: string) => {
    if (!activeUser || locked || saving || !rolePermissions.includes(id)) return;
    const next = new Set(draftRevoked);
    if (next.has(id)) {
      // Khôi phục quyền → khôi phục luôn quyền xem mà nó phụ thuộc
      next.delete(id);
      permissions.find((item) => item.id === id)?.requires?.forEach((required) => next.delete(required));
    } else {
      // Thu hồi quyền → thu hồi luôn các quyền phụ thuộc vào nó
      next.add(id);
      for (const permission of permissions) {
        if (permission.requires?.includes(id) && rolePermissions.includes(permission.id)) next.add(permission.id);
      }
    }
    setDraft(rolePermissions.filter((item) => next.has(item)));
  };

  const resetToRole = () => setDraft([]);

  const clearDraft = (userId: Id) => {
    setDrafts((current) => {
      const next = { ...current };
      delete next[userId];
      return next;
    });
  };

  const discard = () => {
    if (!selectedUserId) return;
    clearDraft(selectedUserId);
    setError('');
    setNotice('Đã hoàn tác thay đổi chưa lưu.');
  };

  const save = async () => {
    if (!activeUser || !dirty || locked) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await rolePermissionService.updateUserOverride({ userId: activeUser.id, revoked: draftRevoked });
      setOverrides((current) => [
        ...current.filter((item) => item.userId !== updated.userId),
        ...(updated.revoked.length ? [updated] : []),
      ]);
      clearDraft(activeUser.id);
      setNotice(`Đã lưu giới hạn quyền cho ${activeUser.name}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không lưu được giới hạn quyền.');
    } finally {
      setSaving(false);
    }
  };

  return {
    users, selectedUserId, selectUser: setSelectedUserId, activeUser,
    rolePermissions, effectivePermissions, revoked: draftRevoked, locked, dirty,
    restrictedUserIds, dirtyUserIds, loading, saving, error, notice, refresh,
    togglePermission, resetToRole, discard, save,
  };
}
