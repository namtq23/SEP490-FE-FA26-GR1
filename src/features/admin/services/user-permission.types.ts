import type { Id } from '@/types/common';

/**
 * Quyền riêng theo từng người dùng (bảng BE `user_permission`), ngoài quyền mặc định của vai trò.
 *  GRANT = cho thêm quyền vai trò chưa có · REVOKE = bớt quyền vai trò đang có.
 * Quyền hiệu lực = quyền vai trò + GRANT − REVOKE (BE tính, `/auth/me` trả về quyền hiệu lực).
 * API: GET /users/permission-overrides · GET|PUT /users/:id/permissions.
 */
export type PermissionEffect = 'GRANT' | 'REVOKE';

export interface PermissionOverride {
  code: string;
  effect: PermissionEffect;
}

export interface UserPermissionOverride extends PermissionOverride {
  name: string;
  module: string;
  /** Id (BE) của quản trị viên đặt quyền này. */
  createdBy: number | null;
  createdAt: string;
}

export interface UserPermissions {
  userId: Id;
  /** Quyền mặc định từ các vai trò. */
  rolePermissions: string[];
  overrides: UserPermissionOverride[];
  effectivePermissions: string[];
}

export interface UserRoleRef {
  id: number;
  code: string;
  name: string;
}

/** Một dòng trong danh sách "Người dùng đang có quyền riêng". */
export interface UserWithOverrides {
  id: Id;
  employeeCode: string;
  name: string;
  email: string;
  status: 'active' | 'locked' | 'inactive';
  roles: UserRoleRef[];
  overrides: UserPermissionOverride[];
}

export interface UserPermissionService {
  listUsersWithOverrides(): Promise<UserWithOverrides[]>;
  getUserPermissions(userId: Id): Promise<UserPermissions>;
  /** Thay toàn bộ quyền riêng của user; mảng rỗng = về đúng quyền vai trò. */
  setUserPermissions(userId: Id, overrides: PermissionOverride[]): Promise<UserPermissions>;
}

export const EFFECT_LABELS: Record<PermissionEffect, string> = {
  GRANT: 'Cho thêm',
  REVOKE: 'Bớt',
};
