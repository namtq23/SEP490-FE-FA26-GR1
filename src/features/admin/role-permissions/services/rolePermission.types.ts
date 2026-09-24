import type { Id, Role } from '@/types/common';

export type PermissionGroup = 'overview' | 'accommodation' | 'catalog' | 'partners' | 'sales' | 'security';

export interface PermissionDefinition {
  id: string;
  group: PermissionGroup;
  name: string;
  description: string;
  requires?: string[];
  sensitive?: boolean;
}

export interface RolePolicy {
  role: Role;
  name: string;
  description: string;
  assignedUsers: number;
  permissions: string[];
  isSystem: boolean;
  updatedAt: string;
}

export interface UpdateRolePermissionsInput {
  role: Role;
  permissions: string[];
}

/**
 * Giới hạn quyền cho 1 người dùng cụ thể.
 * Chỉ được thu hồi bớt quyền của vai trò, không cấp thêm:
 * quyền thực tế = quyền của vai trò − revoked.
 */
export interface UserPermissionOverride {
  userId: Id;
  revoked: string[];
  updatedAt: string;
}

export interface UpdateUserOverrideInput {
  userId: Id;
  revoked: string[];
}

export interface RolePermissionService {
  listPermissions(): Promise<PermissionDefinition[]>;
  listRoles(): Promise<RolePolicy[]>;
  updateRolePermissions(input: UpdateRolePermissionsInput): Promise<RolePolicy>;
  listUserOverrides(): Promise<UserPermissionOverride[]>;
  updateUserOverride(input: UpdateUserOverrideInput): Promise<UserPermissionOverride>;
}
