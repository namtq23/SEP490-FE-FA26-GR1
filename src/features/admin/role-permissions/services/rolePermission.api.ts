import { httpClient } from '@/services/httpClient';
import type {
  RolePermissionService, PermissionDefinition, RolePolicy, UpdateRolePermissionsInput,
  UserPermissionOverride, UpdateUserOverrideInput,
} from './rolePermission.types';

export const rolePermissionApiService: RolePermissionService = {
  listPermissions: () => httpClient<PermissionDefinition[]>('/admin/permissions'),
  listRoles: () => httpClient<RolePolicy[]>('/admin/roles'),
  updateRolePermissions: ({ role, permissions }: UpdateRolePermissionsInput) =>
    httpClient<RolePolicy>(`/admin/roles/${encodeURIComponent(role)}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissions }),
    }),
  listUserOverrides: () => httpClient<UserPermissionOverride[]>('/admin/users/permission-overrides'),
  updateUserOverride: ({ userId, revoked }: UpdateUserOverrideInput) =>
    httpClient<UserPermissionOverride>(`/admin/users/${encodeURIComponent(userId)}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ revoked }),
    }),
};
