import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { userPermissionService } from '../services/user-permission.service';
import type { PermissionOverride } from '../services/user-permission.types';
import { adminKeys } from './use-admin';

export const userPermissionKeys = {
  all: [...adminKeys.all, 'user-permissions'] as const,
  overrides: () => [...userPermissionKeys.all, 'overrides'] as const,
  user: (id: Id) => [...userPermissionKeys.all, 'user', id] as const,
};

/** Danh sách user đang có quyền riêng. */
export const useUsersWithOverrides = () =>
  useQuery({
    queryKey: userPermissionKeys.overrides(),
    queryFn: userPermissionService.listUsersWithOverrides,
  });

/** Quyền vai trò + quyền riêng + quyền hiệu lực của một user. */
export const useUserPermissions = (id: Id | null) =>
  useQuery({
    queryKey: userPermissionKeys.user(id ?? ''),
    queryFn: () => userPermissionService.getUserPermissions(id!),
    enabled: !!id,
  });

/** Lưu quyền riêng; làm mới phiên (`['auth']`) để người đang đăng nhập nhận quyền mới. */
export const useSaveUserPermissions = () =>
  useServiceMutation(
    ({ id, overrides }: { id: Id; name: string; overrides: PermissionOverride[] }) =>
      userPermissionService.setUserPermissions(id, overrides),
    {
      invalidate: [userPermissionKeys.all, ['auth']],
      successMessage: 'Đã lưu quyền riêng',
    },
  );
