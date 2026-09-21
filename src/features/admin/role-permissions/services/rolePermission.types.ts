import type { Role } from '@/types/common';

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

export interface RolePermissionService {
  listPermissions(): Promise<PermissionDefinition[]>;
  listRoles(): Promise<RolePolicy[]>;
  updateRolePermissions(input: UpdateRolePermissionsInput): Promise<RolePolicy>;
}
