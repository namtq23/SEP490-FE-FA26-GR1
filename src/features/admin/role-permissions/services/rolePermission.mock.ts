import { MOCK_DELAY_MS } from '@/services/config';
import type { Role } from '@/types/common';
import { mockRolePermissions } from '@/features/admin/mocks/user.fixture';
import { userMockService } from '@/features/admin/services/user.mock';
import { defaultRolePermissions, permissionFixture, ROLE_ORDER } from '../mocks/rolePermission.fixture';
import type { RolePermissionService, RolePolicy, UpdateRolePermissionsInput } from './rolePermission.types';

const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
const policies: Record<Role, Omit<RolePolicy, 'assignedUsers'>> = Object.fromEntries(ROLE_ORDER.map((role) => [role, {
  role,
  name: mockRolePermissions[role].roleName,
  description: mockRolePermissions[role].description,
  permissions: [...defaultRolePermissions[role]],
  isSystem: role === 'admin',
  updatedAt: '2026-09-22T00:00:00.000Z',
}])) as Record<Role, Omit<RolePolicy, 'assignedUsers'>>;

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
};
