import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Role } from '@/types/common';
import { rolePermissionService } from '../services/rolePermission.service';
import type { PermissionDefinition, RolePolicy } from '../services/rolePermission.types';

const samePermissions = (left: string[], right: string[]) =>
  left.length === right.length && left.every((id) => right.includes(id));

export function useRolePermissions() {
  const [roles, setRoles] = useState<RolePolicy[]>([]);
  const [permissions, setPermissions] = useState<PermissionDefinition[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role>('staff');
  const [drafts, setDrafts] = useState<Partial<Record<Role, string[]>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [nextRoles, nextPermissions] = await Promise.all([
        rolePermissionService.listRoles(), rolePermissionService.listPermissions(),
      ]);
      setRoles(nextRoles);
      setPermissions(nextPermissions);
      setDrafts({});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu phân quyền.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const activeRole = roles.find((item) => item.role === selectedRole) ?? null;
  const draftPermissions = drafts[selectedRole] ?? activeRole?.permissions ?? [];
  const dirty = !!activeRole && !samePermissions(draftPermissions, activeRole.permissions);
  const dirtyRoles = useMemo(() => roles.filter((item) => {
    const draft = drafts[item.role];
    return draft && !samePermissions(draft, item.permissions);
  }).map((item) => item.role), [roles, drafts]);

  const togglePermission = (id: string) => {
    if (!activeRole || activeRole.isSystem || saving) return;
    setNotice('');
    setDrafts((current) => {
      const next = new Set(current[selectedRole] ?? activeRole.permissions);
      if (next.has(id)) {
        next.delete(id);
        for (const permission of permissions) {
          if (permission.requires?.includes(id)) next.delete(permission.id);
        }
      } else {
        next.add(id);
        const permission = permissions.find((item) => item.id === id);
        permission?.requires?.forEach((required) => next.add(required));
      }
      return { ...current, [selectedRole]: [...next] };
    });
  };

  const discard = () => {
    setDrafts((current) => {
      const next = { ...current };
      delete next[selectedRole];
      return next;
    });
    setError('');
    setNotice('Đã hoàn tác thay đổi chưa lưu.');
  };

  const save = async () => {
    if (!activeRole || !dirty || activeRole.isSystem) return false;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await rolePermissionService.updateRolePermissions({ role: selectedRole, permissions: draftPermissions });
      setRoles((current) => current.map((item) => item.role === updated.role ? updated : item));
      setDrafts((current) => {
        const next = { ...current };
        delete next[selectedRole];
        return next;
      });
      setNotice(`Đã lưu bộ quyền cho ${updated.name}.`);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không lưu được bộ quyền.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    roles, permissions, selectedRole, selectRole: setSelectedRole, activeRole,
    draftPermissions, dirty, dirtyRoles, loading, saving, error, notice,
    refresh, togglePermission, discard, save,
  };
}
