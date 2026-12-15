import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { adminService, type AuditFilter, type PermissionChange } from '../services/admin.service';
import {
  USER_STATUS_LABELS,
  type UserInput,
  type UserListFilter,
  type UserStatus,
} from '../services/user.types';
import type { RolePermissionChange } from '../services/role-permission.types';

export const adminKeys = {
  all: ['admin'] as const,
  users: (filter?: UserListFilter) => [...adminKeys.all, 'users', filter] as const,
  matrix: () => [...adminKeys.all, 'permission-matrix'] as const,
  rolePermissions: () => [...adminKeys.all, 'role-permissions'] as const,
  audit: (filter: AuditFilter) => [...adminKeys.all, 'audit', filter] as const,
};

export const useUsers = (filter?: UserListFilter, enabled = true) =>
  useQuery({
    queryKey: adminKeys.users(filter),
    queryFn: () => adminService.listUsers(filter),
    placeholderData: keepPreviousData,
    enabled,
  });
export const usePermissionMatrix = () =>
  useQuery({ queryKey: adminKeys.matrix(), queryFn: adminService.getPermissionMatrix });
/** UC-10: vai trò × mã quyền theo BE. */
export const useRolePermissions = () =>
  useQuery({ queryKey: adminKeys.rolePermissions(), queryFn: adminService.listRolePermissions });

export const useAuditLogs = (filter: AuditFilter = {}) =>
  useQuery({
    queryKey: adminKeys.audit(filter),
    queryFn: () => adminService.listAuditLogs(filter),
    placeholderData: keepPreviousData,
  });

/** Một trang nhật ký (phân trang phía server). */
export const useAuditLogPage = (filter: AuditFilter, page: number, pageSize: number) =>
  useQuery({
    queryKey: [...adminKeys.audit(filter), 'page', page, pageSize] as const,
    queryFn: () => adminService.listAuditLogPage(filter, page, pageSize),
    placeholderData: keepPreviousData,
  });

/** Đổi người dùng/quyền → phiên đăng nhập nạp lại (menu, nút, route theo ma trận mới). */
const invalidate = [adminKeys.all, ['auth']];

export const useSaveUser = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: UserInput | Partial<UserInput> }) =>
      id ? adminService.updateUser(id, input) : adminService.createUser(input as UserInput),
    {
      invalidate,
      // Lỗi "quản trị viên cuối cùng" hiện dưới trường trong Sheet → không toast trùng.
      successMessage: (user) => `Đã lưu ${user.name}`,
    },
  );

export const useSetUserStatus = () =>
  useServiceMutation(
    ({ id, status }: { id: Id; status: UserStatus }) => adminService.setUserStatus(id, status),
    {
      invalidate,
      successMessage: (user) => `${user.name}: ${USER_STATUS_LABELS[user.status]}`,
    },
  );

export const useDeleteUser = () =>
  useServiceMutation((id: Id) => adminService.deleteUser(id), {
    invalidate,
    successMessage: 'Đã xoá người dùng',
  });

export const useSavePermissionChanges = () =>
  useServiceMutation((changes: PermissionChange[]) => adminService.savePermissionChanges(changes), {
    invalidate,
    successMessage: 'Đã lưu ma trận phân quyền',
  });

/** UC-11: lưu lần lượt bộ quyền mới của từng vai trò đã đổi. */
export const useSaveRolePermissions = () =>
  useServiceMutation(
    async (changes: RolePermissionChange[]) => {
      for (const { roleId, permissions } of changes) {
        await adminService.setRolePermissions(roleId, permissions);
      }
      return changes.length;
    },
    {
      invalidate,
      successMessage: (count) => `Đã lưu quyền của ${count} vai trò`,
    },
  );
