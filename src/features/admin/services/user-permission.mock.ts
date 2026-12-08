import { now } from '@/lib/clock';
import { logAudit } from '@/mocks/effects';
import { MockError, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { Id, Role } from '@/types/common';
import { effectivePermissions, normalizeOverrides } from '../utils/user-permission-draft';
import { withAdminFields } from '../utils/user-utils';
import { SEED_PERMISSIONS, SEED_ROLES } from './role-permission.mock-data';
import { ADMIN_PERMISSION_CODE, ADMIN_ROLE_CODE } from './role-permission.types';
import type {
  PermissionOverride,
  UserPermissionOverride,
  UserPermissionService,
  UserPermissions,
  UserWithOverrides,
} from './user-permission.types';

/** Vai trò FE → mã vai trò BE (giống admin.api). */
const ROLE_BE_CODE: Record<Role, string> = {
  department_head: 'TONG_QUAN',
  sales_head: 'TRUONG_BP_SALE',
  manager: 'QUAN_LY',
  staff: 'NHAN_VIEN_GIA',
  seller: 'SALE',
  admin: 'QUAN_TRI',
};

/** Quyền riêng giả lập (theo phiên, không lưu vào kho mock). Bộ quyền vai trò lấy từ seed. */
let store = new Map<Id, UserPermissionOverride[]>();

export function resetUserPermissionMock(): void {
  store = new Map();
}

function findUser(userId: Id) {
  const user = mockStore.read((db) => withAdminFields(db.users).find((u) => u.id === userId));
  if (!user) throw new MockError('Không tìm thấy người dùng', 'not_found');
  return user;
}

const roleOf = (role: Role) => SEED_ROLES.find((r) => r.code === ROLE_BE_CODE[role]);

function permissionsOf(userId: Id): UserPermissions {
  const user = findUser(userId);
  const rolePermissions = [...(roleOf(user.role)?.permissions ?? [])].sort();
  const overrides = store.get(userId) ?? [];
  return {
    userId,
    rolePermissions,
    overrides,
    effectivePermissions: effectivePermissions(rolePermissions, overrides),
  };
}

export const userPermissionMock: UserPermissionService = {
  listUsersWithOverrides: () =>
    respond(() =>
      [...store.entries()]
        .filter(([, list]) => list.length > 0)
        .map(([id, overrides]): UserWithOverrides => {
          const user = findUser(id);
          const role = roleOf(user.role);
          return {
            id,
            employeeCode: user.employeeCode ?? '',
            name: user.name,
            email: user.email,
            status: user.status,
            roles: role ? [{ id: role.id, code: role.code, name: role.name }] : [],
            overrides,
          };
        })
        .sort((a, b) => a.employeeCode.localeCompare(b.employeeCode)),
    ),

  getUserPermissions: (userId) => respond(() => permissionsOf(userId)),

  setUserPermissions: (userId, input: PermissionOverride[]) =>
    respond(() => {
      const user = findUser(userId);
      const actor = mockStore.read((db) => requireActor(db));
      if (input.some((o) => o.code === ADMIN_PERMISSION_CODE))
        throw new MockError('Quyền quản trị người dùng chỉ cấp hoặc bỏ qua vai trò Quản trị', 'locked_cell');
      if (actor.id !== userId && ROLE_BE_CODE[user.role] === ADMIN_ROLE_CODE)
        throw new MockError('Không đổi được quyền của quản trị viên khác', 'locked_cell');
      const unknown = input.filter((o) => !SEED_PERMISSIONS.some((p) => p.code === o.code));
      if (unknown.length > 0)
        throw new MockError(`Mã quyền không tồn tại: ${unknown.map((o) => o.code).join(', ')}`);

      const before = store.get(userId) ?? [];
      const rolePermissions = roleOf(user.role)?.permissions ?? [];
      const next = normalizeOverrides(rolePermissions, input).map((o): UserPermissionOverride => {
        const kept = before.find((b) => b.code === o.code && b.effect === o.effect);
        const def = SEED_PERMISSIONS.find((p) => p.code === o.code)!;
        return kept ?? { ...o, name: def.name, module: def.module, createdBy: null, createdAt: now() };
      });
      store.set(userId, next);
      const describe = (list: PermissionOverride[]) =>
        list.map((o) => `${o.effect === 'GRANT' ? '+' : '−'}${o.code}`).join(', ') || '—';
      mockStore.write(['auditLogs'], (db) =>
        logAudit(db, {
          actorId: actor.id,
          area: 'permissions',
          action: `đổi quyền riêng của ${user.name}`,
          target: user.name,
          before: describe(before),
          after: describe(next),
        }),
      );
      return permissionsOf(userId);
    }),
};
