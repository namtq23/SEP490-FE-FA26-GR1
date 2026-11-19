import { now } from '@/lib/clock';
import { ROLE_LABELS } from '@/lib/labels';
import { isLockedCell, PERMISSION_AREAS, PERMISSION_LEVEL_SYMBOL } from '@/lib/permission-matrix';
import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { diffFields, initialFields } from '../utils/audit-diff';
import { localDateOf } from '@/lib/format';
import { isLastActiveAdmin, nextEmployeeCode, USER_FIELDS, withAdminFields } from '../utils/user-utils';
import type { AdminService } from './admin.service';
import type { AuditLog } from './audit.types';
import { SEED_PERMISSIONS, SEED_ROLES } from './role-permission.mock-data';
import { ADMIN_PERMISSION_CODE, isLockedRole, type RoleWithPermissions } from './role-permission.types';
import {
  LAST_ADMIN_DELETE_MESSAGE,
  LAST_ADMIN_MESSAGE,
  LAST_ADMIN_ROLE_MESSAGE,
  USER_STATUS_LABELS,
  type UserStatus,
} from './user.types';

const STATUS_ACTIONS: Record<UserStatus, string> = {
  locked: 'khoá tài khoản',
  inactive: 'ngưng hoạt động',
  active: 'mở khoá tài khoản',
};

/** Ghi nhật ký "Bị chặn" rồi báo lỗi (thao tác không đổi dữ liệu). */
function blocked(entry: Omit<AuditLog, 'id' | 'at' | 'actorId' | 'result'>, message: string): never {
  mockStore.write(['auditLogs'], (db) =>
    logAudit(db, {
      ...entry,
      actorId: requireActor(db).id,
      result: 'blocked',
      reason: 'quản trị viên cuối cùng',
    }),
  );
  throw new MockError(message, 'last_admin');
}

const GRANT_ADMIN_MESSAGE = 'Không cấp được vai trò Quản trị cho người dùng khác';

/** Bộ quyền theo vai trò (mô hình BE) — giữ trong bộ nhớ phiên mock, nạp lại trang thì về mặc định. */
let mockRoles: RoleWithPermissions[] = structuredClone(SEED_ROLES);

export const adminMock: AdminService = {
  listUsers: (filter) =>
    respond(() => {
      let users = mockStore.read((db) => withAdminFields(db.users));

      // Áp bộ lọc (server-side)
      if (filter?.q) {
        const q = filter.q.trim().toLowerCase();
        users = users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            (u.employeeCode ?? '').toLowerCase().includes(q),
        );
      }
      if (filter?.dept && filter.dept !== 'all') {
        users = users.filter((u) => u.department === filter.dept);
      }
      if (filter?.role && filter.role !== 'all') {
        users = users.filter((u) => u.role === filter.role);
      }
      if (filter?.status && filter.status !== 'all') {
        users = users.filter((u) => u.status === filter.status);
      }

      // Phân trang
      const page = filter?.page ?? 1;
      const pageSize = filter?.pageSize ?? 25;
      const total = users.length;
      const totalPages = Math.ceil(total / pageSize);
      const start = (page - 1) * pageSize;
      const pageData = users.slice(start, start + pageSize);

      return {
        data: pageData,
        meta: { page, pageSize, total, totalPages },
      };
    }, 0),
  createUser: (input) =>
    respond(() =>
      mockStore.write(['users', 'auditLogs'], (db) => {
        if (input.role === 'admin') throw new MockError(GRANT_ADMIN_MESSAGE, 'admin_grant');
        const email = input.email.trim().toLowerCase();
        if (db.users.some((u) => u.email.toLowerCase() === email))
          throw new MockError(`Email ${email} đã được dùng`);
        const user = {
          ...input,
          email,
          id: newId('u'),
          employeeCode: nextEmployeeCode(db.users),
          createdAt: now(),
        };
        db.users.push(user);
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'users',
          action: 'tạo người dùng',
          target: `${user.name} (${user.employeeCode})`,
          after: `${ROLE_LABELS[user.role]} · ${USER_STATUS_LABELS[user.status]}`,
          changes: initialFields(user, USER_FIELDS),
        });
        return user;
      }),
    ),
  updateUser: (id, input) =>
    respond(() => {
      const { user, users } = mockStore.read((db) => ({
        user: byId(db.users, id, 'người dùng'),
        users: db.users,
      }));
      const me = mockStore.read((db) => requireActor(db));
      if (input.role && input.role !== user.role && user.role === 'admin' && user.id !== me.id)
        throw new MockError('Không đổi được vai trò của quản trị viên khác', 'other_admin');
      if (input.role === 'admin' && user.role !== 'admin')
        throw new MockError(GRANT_ADMIN_MESSAGE, 'admin_grant');
      const losesAdmin =
        isLastActiveAdmin(user, users) &&
        ((input.role && input.role !== 'admin') || (input.status && input.status !== 'active'));
      if (losesAdmin) {
        const roleChange = input.role && input.role !== 'admin';
        blocked(
          {
            area: 'users',
            action: roleChange ? 'đổi vai trò' : STATUS_ACTIONS[input.status ?? 'locked'],
            target: user.name,
          },
          roleChange ? LAST_ADMIN_ROLE_MESSAGE : LAST_ADMIN_MESSAGE,
        );
      }
      return mockStore.write(['users', 'auditLogs'], (db) => {
        const row = byId(db.users, id, 'người dùng');
        const email = input.email?.trim().toLowerCase();
        if (email && db.users.some((u) => u.id !== id && u.email.toLowerCase() === email))
          throw new MockError(`Email ${email} đã được dùng`);
        const before = structuredClone(row);
        Object.assign(row, input, email ? { email } : {});
        if (row.role !== 'staff' && row.role !== 'manager') row.department = null;
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'users',
          action: 'sửa người dùng',
          target: row.name,
          before: ROLE_LABELS[before.role],
          after: ROLE_LABELS[row.role],
          changes: diffFields(before, row, USER_FIELDS),
        });
        return withAdminFields([row])[0];
      });
    }),
  setUserStatus: (id, status) =>
    respond(() => {
      const { user, users } = mockStore.read((db) => ({
        user: byId(db.users, id, 'người dùng'),
        users: db.users,
      }));
      if (status !== 'active' && isLastActiveAdmin(user, users)) {
        blocked({ area: 'users', action: STATUS_ACTIONS[status], target: user.name }, LAST_ADMIN_MESSAGE);
      }
      return mockStore.write(['users', 'auditLogs'], (db) => {
        const row = byId(db.users, id, 'người dùng');
        const before = USER_STATUS_LABELS[row.status];
        row.status = status;
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'users',
          action: STATUS_ACTIONS[status],
          target: row.name,
          before,
          after: USER_STATUS_LABELS[status],
          changes: [{ field: 'Trạng thái', before, after: USER_STATUS_LABELS[status] }],
        });
        return withAdminFields([row])[0];
      });
    }),
  deleteUser: (id) =>
    respond(() => {
      const { actor, user, users } = mockStore.read((db) => ({
        actor: requireActor(db),
        user: byId(db.users, id, 'người dùng'),
        users: db.users,
      }));
      if (actor.id === id) throw new MockError('Không thể xoá tài khoản của chính mình', 'self_delete');
      if (isLastActiveAdmin(user, users)) {
        blocked({ area: 'users', action: 'xoá người dùng', target: user.name }, LAST_ADMIN_DELETE_MESSAGE);
      }
      return mockStore.write(['users', 'auditLogs'], (db) => {
        const row = byId(db.users, id, 'người dùng');
        db.users.splice(db.users.indexOf(row), 1);
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'users',
          action: 'xoá người dùng',
          target: `${row.name} (${row.employeeCode ?? row.id})`,
        });
      });
    }),
  getPermissionMatrix: () => respond(() => mockStore.read((db) => db.permissionMatrix), 0),
  savePermissionChanges: (changes) =>
    respond(() =>
      mockStore.write(['permissionMatrix', 'auditLogs'], (db) => {
        const actor = requireActor(db);
        if (changes.some(({ role, area }) => isLockedCell(role, area)))
          throw new MockError('Không bỏ được quyền quản trị', 'locked_cell');
        for (const { role, area, level } of changes) {
          const before = db.permissionMatrix[role][area];
          if (before === level) continue;
          db.permissionMatrix[role][area] = level;
          const areaLabel = PERMISSION_AREAS.find((a) => a.area === area)?.label ?? area;
          logAudit(db, {
            actorId: actor.id,
            area: 'permissions',
            action: `đổi quyền ${ROLE_LABELS[role]}`,
            target: areaLabel,
            before: PERMISSION_LEVEL_SYMBOL[before],
            after: PERMISSION_LEVEL_SYMBOL[level],
            changes: [
              {
                field: areaLabel,
                before: PERMISSION_LEVEL_SYMBOL[before],
                after: PERMISSION_LEVEL_SYMBOL[level],
              },
            ],
          });
        }
        return db.permissionMatrix;
      }),
    ),
  listRolePermissions: () => respond(() => ({ roles: mockRoles, permissions: SEED_PERMISSIONS }), 0),
  setRolePermissions: (roleId, permissions) =>
    respond(() => {
      const role = mockRoles.find((r) => r.id === roleId);
      if (!role) throw new MockError('Không tìm thấy vai trò', 'not_found');
      if (isLockedRole(role.code))
        throw new MockError('Không sửa được bộ quyền của vai trò Quản trị', 'locked_cell');
      if (permissions.includes(ADMIN_PERMISSION_CODE) && !role.permissions.includes(ADMIN_PERMISSION_CODE))
        throw new MockError('Không gán được quyền user.admin cho vai trò khác Quản trị', 'locked_cell');
      const before = role.permissions;
      const next = SEED_PERMISSIONS.map((p) => p.code).filter((c) => permissions.includes(c));
      mockRoles = mockRoles.map((r) => (r.id === roleId ? { ...r, permissions: next } : r));
      mockStore.write(['auditLogs'], (db) =>
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'permissions',
          action: `đổi bộ quyền ${role.name}`,
          target: role.name,
          before: before.join(', ') || '—',
          after: next.join(', ') || '—',
        }),
      );
      return mockRoles.find((r) => r.id === roleId)!;
    }),
  listAuditLogs: (filter = {}) =>
    respond(() =>
      mockStore.read((db) =>
        db.auditLogs
          .filter((l) => !filter.actorId || l.actorId === filter.actorId)
          .filter((l) => !filter.area || l.area === filter.area)
          .filter((l) => !filter.result || (l.result ?? 'success') === filter.result)
          .filter((l) => !filter.from || localDateOf(l.at) >= filter.from)
          .filter((l) => !filter.to || localDateOf(l.at) <= filter.to)
          .sort((a, b) => b.at.localeCompare(a.at)),
      ),
    ),
  listAuditLogPage: async (filter, page, pageSize) => {
    const all = await adminMock.listAuditLogs(filter);
    return { data: all.slice((page - 1) * pageSize, page * pageSize), total: all.length };
  },
};
