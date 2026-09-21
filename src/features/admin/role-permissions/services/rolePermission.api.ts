import { httpClient } from '@/services/httpClient';
import type { RolePermissionService, PermissionDefinition, RolePolicy, UpdateRolePermissionsInput } from './rolePermission.types';

export const rolePermissionApiService: RolePermissionService = {
  listPermissions: () => httpClient<PermissionDefinition[]>('/admin/permissions'),
  listRoles: () => httpClient<RolePolicy[]>('/admin/roles'),
  updateRolePermissions: ({ role, permissions }: UpdateRolePermissionsInput) =>
    httpClient<RolePolicy>(`/admin/roles/${encodeURIComponent(role)}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissions }),
    }),
};
