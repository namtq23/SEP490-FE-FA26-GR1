import { MOCK_DELAY_MS } from '@/services/config';
import type { Role } from '@/types/common';
import { mockRolePermissions } from '@/features/admin/mocks/user.fixture';
import { userMockService } from '@/features/admin/services/user.mock';
import { defaultRolePermissions, defaultUserOverrides, permissionFixture, ROLE_ORDER } from '../mocks/rolePermission.fixture';
import type {
  RolePermissionService, RolePolicy, UpdateRolePermissionsInput, UpdateUserOverrideInput, UserPermissionOverride,
} from './rolePermission.types';

const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
const policies: Record<Role, Omit<RolePolicy, 'assignedUsers'>> = Object.fromEntries(ROLE_ORDER.map((role) => [role, {
  role,
  name: mockRolePermissions[role].roleName,
  description: mockRolePermissions[role].description,
  permissions: [...defaultRolePermissions[role]],
  isSystem: role === 'admin',
  updatedAt: '2026-09-22T00:00:00.000Z',
}])) as Record<Role, Omit<RolePolicy, 'assignedUsers'>>;
let userOverrides: UserPermissionOverride[] = defaultUserOverrides.map((item) => ({ ...item, revoked: [...item.revoked] }));

async function withUserCount(role: Role): Promise<RolePolicy> {
  const stats = await userMockService.getStats();
  return { ...policies[role], permissions: [...policies[role].permissions], assignedUsers: stats.roleCounts[role] };
}

export const rolePermissionMockService: RolePermissionService = {
  async listPermissions() {
    await delay();
    return permissionFixture.map((item) => ({ ...item, requires: item.requires ? [...item.requires] : undefined }));
  },
  async listRoles() {
    await delay();
    const stats = await userMockService.getStats();
    return ROLE_ORDER.map((role) => ({ ...policies[role], permissions: [...policies[role].permissions], assignedUsers: stats.roleCounts[role] }));
  },
  async updateRolePermissions(input: UpdateRolePermissionsInput) {
    await delay();
    if (!ROLE_ORDER.includes(input.role)) throw new Error('Vai trò không hợp lệ.');
    if (input.role === 'admin') throw new Error('Bộ quyền quản trị viên hệ thống được cố định.');
    const selected = new Set(input.permissions);
    if (selected.size !== input.permissions.length || [...selected].some((id) => !permissionFixture.some((item) => item.id === id))) {
      throw new Error('Danh sách quyền không hợp lệ.');
    }
    for (const permission of permissionFixture) {
      if (selected.has(permission.id) && permission.requires?.some((required) => !selected.has(required))) {
        throw new Error(`Quyền “${permission.name}” cần có quyền xem tương ứng.`);
      }
    }
    policies[input.role] = {
      ...policies[input.role],
      permissions: permissionFixture.filter((item) => selected.has(item.id)).map((item) => item.id),
      updatedAt: new Date().toISOString(),
    };
    return withUserCount(input.role);
  },
  async listUserOverrides() {
    await delay();
    return userOverrides.map((item) => ({ ...item, revoked: [...item.revoked] }));
  },
  async updateUserOverride(input: UpdateUserOverrideInput) {
    await delay();
    const user = await userMockService.getUserById(input.userId);
    if (user.role === 'admin') throw new Error('Không thể giới hạn quyền của quản trị viên hệ thống.');
    const rolePermissions = policies[user.role].permissions;
    const revoked = new Set(input.revoked);
    if ([...revoked].some((id) => !rolePermissions.includes(id))) {
      throw new Error('Chỉ được thu hồi quyền nằm trong vai trò của người dùng.');
    }
    for (const permission of permissionFixture) {
      const granted = rolePermissions.includes(permission.id) && !revoked.has(permission.id);
      if (granted && permission.requires?.some((required) => revoked.has(required))) {
        throw new Error(`Quyền “${permission.name}” cần có quyền xem tương ứng.`);
      }
    }
    const next: UserPermissionOverride = {
      userId: input.userId,
      revoked: rolePermissions.filter((id) => revoked.has(id)),
      updatedAt: new Date().toISOString(),
    };
    userOverrides = [...userOverrides.filter((item) => item.userId !== input.userId), ...(next.revoked.length ? [next] : [])];
    return { ...next, revoked: [...next.revoked] };
  },
};
