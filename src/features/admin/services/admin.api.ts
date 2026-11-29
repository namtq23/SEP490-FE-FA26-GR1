import { httpClient } from '@/lib/http-client';
import type { Department, Role } from '@/types/common';
import type { AdminService, AuditFilter, AuditLogPage } from './admin.service';
import type { AuditArea, AuditLog } from './audit.types';
import type { PermissionDef, RoleWithPermissions } from './role-permission.types';
import type { User, UserListFilter, UserStatus } from './user.types';

/* ------------------------------------------------------------------ */
/*  Kiểu dữ liệu từ Backend (Postgres / Express)                     */
/* ------------------------------------------------------------------ */

interface BeRef {
  id: number;
  code: string;
  name: string;
}

interface BeUser {
  id: number;
  employeeCode: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string;
  status: 'ACTIVE' | 'LOCKED' | 'INACTIVE';
  lastLoginAt: string | null;
  createdAt: string;
  roles: BeRef[];
  departments: BeRef[];
}

interface BePaginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

/* ------------------------------------------------------------------ */
/*  Mapping: BE response → FE User type                               */
/* ------------------------------------------------------------------ */

/** Map mã vai trò DB (role.code) → Role type ở FE. */
const ROLE_CODE_MAP: Record<string, Role> = {
  TONG_QUAN: 'department_head',
  TRUONG_BP_SALE: 'sales_head',
  QUAN_LY: 'manager',
  NHAN_VIEN_GIA: 'staff',
  SALE: 'seller',
  QUAN_TRI: 'admin',
};

/** Map Role type ở FE → mã vai trò DB (role.code). */
const ROLE_BE_CODE: Record<Role, string> = {
  department_head: 'TONG_QUAN',
  sales_head: 'TRUONG_BP_SALE',
  manager: 'QUAN_LY',
  staff: 'NHAN_VIEN_GIA',
  seller: 'SALE',
  admin: 'QUAN_TRI',
};

/** Map mã phòng ban DB (department.code) → Department type ở FE. */
const DEPT_CODE_MAP: Record<string, Department> = {
  LUU_TRU: 'accommodation',
  NHA_HANG_CANH_DIEM: 'restaurant_attraction',
  XE_VISA: 'vehicle_visa',
  THI_TRUONG: 'sales',
  BAN_GIAM_DOC: 'executive',
};

/** Map Department type ở FE → mã phòng ban DB (department.code). */
const DEPT_BE_CODE: Record<Department, string> = {
  accommodation: 'LUU_TRU',
  restaurant_attraction: 'NHA_HANG_CANH_DIEM',
  vehicle_visa: 'XE_VISA',
  sales: 'THI_TRUONG',
  executive: 'BAN_GIAM_DOC',
};

function buildFullName(first: string, middle: string | null, last: string): string {
  // Tên tiếng Việt: Họ + Tên đệm + Tên → "Nguyễn Ngọc Lan"
  return [last, middle, first].filter(Boolean).join(' ');
}

function mapBeUserToFe(be: BeUser): User {
  const name = buildFullName(be.firstName, be.middleName, be.lastName);
  // Lấy vai trò/bộ phận chuẩn đầu tiên; vai trò lạ (vd DEMO-RP3-*) không được hiểu nhầm thành "Nhân viên giá".
  const primaryRole = be.roles.find((r) => ROLE_CODE_MAP[r.code]);
  const primaryDept = be.departments.find((d) => DEPT_CODE_MAP[d.code]);

  return {
    id: String(be.id),
    name,
    shortName: be.firstName,
    email: be.email,
    role: primaryRole ? (ROLE_CODE_MAP[primaryRole.code] as Role) : 'staff',
    roleAssigned: primaryRole !== undefined,
    department: primaryDept ? (DEPT_CODE_MAP[primaryDept.code] ?? null) : null,
    status: be.status.toLowerCase() as UserStatus,
    isDemoPrimary: false,
    createdAt: be.createdAt,
    employeeCode: be.employeeCode,
    lastLoginAt: be.lastLoginAt ?? undefined,
  };
}

/* ------------------------------------------------------------------ */
/*  Catalog vai trò / bộ phận (mã BE → ID)                            */
/* ------------------------------------------------------------------ */

interface CatalogIds {
  roleIdByCode: (code: string) => number | undefined;
  deptIdByCode: (code: string) => number | undefined;
}

let catalogPromise: Promise<CatalogIds> | undefined;

function loadCatalogIds(): Promise<CatalogIds> {
  catalogPromise ??= (async () => {
    const [roles, departments] = await Promise.all([
      httpClient.get<BeRef[]>('/catalog/roles'),
      httpClient.get<BeRef[]>('/catalog/departments'),
    ]);
    const rolesByCode = new Map(roles.map((r) => [r.code, r.id]));
    const deptsByCode = new Map(departments.map((d) => [d.code, d.id]));
    return {
      roleIdByCode: (code) => rolesByCode.get(code),
      deptIdByCode: (code) => deptsByCode.get(code),
    };
  })();
  return catalogPromise;
}

/* ------------------------------------------------------------------ */
/*  AdminService implementation (gọi API thật)                        */
/* ------------------------------------------------------------------ */

/** Trạng thái → endpoint BE: khoá tạm (`lock`), ngưng hoạt động khi nghỉ việc (`deactivate`), mở lại (`unlock`). */
const STATUS_ACTION: Record<UserStatus, 'lock' | 'unlock' | 'deactivate'> = {
  active: 'unlock',
  locked: 'lock',
  inactive: 'deactivate',
};

/** Dòng nhật ký BE (`GET /admin/audit-logs`): đã diễn giải sẵn hành động, đối tượng, trường đổi. */
interface BeAuditEntry {
  id: number;
  at: string;
  actorId: number | null;
  actorName: string | null;
  area: AuditArea;
  action: string;
  target: string;
  changes: { field: string; before?: string; after?: string }[];
}

/** `GET /admin/audit-logs` (chia trang phía server). BE chỉ ghi thay đổi thành công, nên "Bị chặn" luôn rỗng. */
async function fetchAuditPage(filter: AuditFilter, page: number, pageSize: number): Promise<AuditLogPage> {
  if (filter.result === 'blocked') return { data: [], total: 0 };
  const res = await httpClient.get<{ data: BeAuditEntry[]; meta: { total: number } }>('/admin/audit-logs', {
    actorId: filter.actorId,
    area: filter.area,
    from: filter.from,
    to: filter.to,
    page,
    pageSize,
  });
  return {
    total: res.meta.total,
    data: res.data.map((r): AuditLog => ({
      id: String(r.id),
      at: r.at,
      actorId: r.actorId === null ? 'system' : String(r.actorId),
      actorName: r.actorName ?? undefined,
      area: r.area,
      action: r.action,
      target: r.target,
      changes: r.changes,
    })),
  };
}

export const adminApi: AdminService = {
  listUsers: async (filter?: UserListFilter) => {
    // BE trả paginated; FE gửi filter (đã đổi sang mã BE) + paging và nhận lại trang hiện tại
    const res = await httpClient.get<BePaginated<BeUser>>('/users', {
      search: filter?.q?.trim() || undefined,
      department: filter?.dept && filter.dept !== 'all' ? DEPT_BE_CODE[filter.dept as Department] : undefined,
      role: filter?.role && filter.role !== 'all' ? ROLE_BE_CODE[filter.role as Role] : undefined,
      status: filter?.status && filter.status !== 'all' ? filter.status.toUpperCase() : undefined,
      page: filter?.page ?? 1,
      pageSize: filter?.pageSize ?? 25,
    });
    return {
      data: res.data.map(mapBeUserToFe),
      meta: res.meta,
    };
  },

  createUser: async (input) => {
    // FE UserInput → BE CreateUserBody. Mã NV do BE tự sinh; vai trò/bộ phận gửi theo ID.
    const { roleIdByCode, deptIdByCode } = await loadCatalogIds();
    const roleId = roleIdByCode(ROLE_BE_CODE[input.role]);
    const deptId = input.department ? deptIdByCode(DEPT_BE_CODE[input.department]) : undefined;
    const body = {
      firstName: input.shortName ?? input.name.split(' ').pop() ?? '',
      middleName: null as string | null,
      lastName: input.name.split(' ')[0] ?? '',
      email: input.email,
      // Bỏ trống password → BE tự sinh mật khẩu tạm và gửi qua email chào mừng.
      roleIds: roleId !== undefined ? [roleId] : [],
      departmentIds: deptId !== undefined ? [deptId] : [],
    };
    const be = await httpClient.post<BeUser>('/users', body);
    return mapBeUserToFe(be);
  },

  updateUser: async (id, input) => {
    const { roleIdByCode, deptIdByCode } = await loadCatalogIds();
    // Hồ sơ (tên/email) qua PATCH; vai trò/bộ phận/trạng thái qua endpoint riêng của BE.
    const body: Record<string, unknown> = {};
    if (input.email) body.email = input.email;
    if (input.name) {
      const parts = input.name.split(' ');
      body.lastName = parts[0];
      body.firstName = parts[parts.length - 1];
      if (parts.length > 2) body.middleName = parts.slice(1, -1).join(' ');
    }
    let be = await httpClient.patch<BeUser>(`/users/${id}`, body);
    if (input.role) {
      const roleId = roleIdByCode(ROLE_BE_CODE[input.role]);
      if (roleId !== undefined)
        be = await httpClient.put<BeUser>(`/users/${id}/roles`, { roleIds: [roleId] });
    }
    if (input.department !== undefined) {
      const deptId = input.department ? deptIdByCode(DEPT_BE_CODE[input.department]) : undefined;
      be = await httpClient.put<BeUser>(`/users/${id}/departments`, {
        departmentIds: deptId !== undefined ? [deptId] : [],
      });
    }
    if (input.status) be = await httpClient.post<BeUser>(`/users/${id}/${STATUS_ACTION[input.status]}`);
    return mapBeUserToFe(be);
  },

  setUserStatus: async (id, status) =>
    mapBeUserToFe(await httpClient.post<BeUser>(`/users/${id}/${STATUS_ACTION[status]}`)),

  deleteUser: (id) => httpClient.delete<void>(`/users/${id}`),

  getPermissionMatrix: () => httpClient.get('/catalog/permissions'),

  savePermissionChanges: (changes) => httpClient.put('/catalog/permissions', { changes }),

  listRolePermissions: async () => {
    const [roles, permissions] = await Promise.all([
      httpClient.get<RoleWithPermissions[]>('/catalog/roles'),
      httpClient.get<PermissionDef[]>('/catalog/permissions'),
    ]);
    return { roles, permissions };
  },

  setRolePermissions: (roleId, permissions) =>
    httpClient.put<RoleWithPermissions>(`/catalog/roles/${roleId}/permissions`, {
      permissionCodes: permissions,
    }),

  listAuditLogs: async (filter) => (await fetchAuditPage(filter ?? {}, 1, 100)).data,
  listAuditLogPage: (filter, page, pageSize) => fetchAuditPage(filter, page, pageSize),
};
