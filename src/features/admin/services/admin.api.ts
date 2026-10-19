import { httpClient } from '@/lib/http-client';
import type { Department, Role } from '@/types/common';
import type { AdminService } from './admin.service';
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
  QUAN_LY: 'manager',
  NHAN_VIEN_GIA: 'staff',
  SALE: 'seller',
  QUAN_TRI: 'admin',
};

/** Map Role type ở FE → mã vai trò DB (role.code). */
const ROLE_BE_CODE: Record<Role, string> = {
  department_head: 'TONG_QUAN',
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
  const primaryRole = be.roles[0];
  const primaryDept = be.departments[0];

  return {
    id: String(be.id),
    name,
    shortName: be.firstName,
    email: be.email,
    role: (primaryRole ? ROLE_CODE_MAP[primaryRole.code] : 'staff') as Role,
    department: primaryDept ? (DEPT_CODE_MAP[primaryDept.code] ?? null) : null,
    status: be.status.toLowerCase() as UserStatus,
    isDemoPrimary: false,
    createdAt: be.createdAt,
    employeeCode: be.employeeCode,
    lastLoginAt: be.lastLoginAt ?? undefined,
  };
}

/* ------------------------------------------------------------------ */
/*  AdminService implementation (gọi API thật)                        */
/* ------------------------------------------------------------------ */

export const adminApi: AdminService = {
  listUsers: async (filter?: UserListFilter) => {
    // BE trả paginated; FE gửi filter (đã đổi sang mã BE) + paging và nhận lại trang hiện tại
    const res = await httpClient.get<BePaginated<BeUser>>('/users', {
      search: filter?.q?.trim() || undefined,
      department:
        filter?.dept && filter.dept !== 'all' ? DEPT_BE_CODE[filter.dept as Department] : undefined,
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
    // FE UserInput → BE CreateUserBody. Mã NV do BE tự sinh; vai trò/bộ phận gửi theo mã BE.
    const body = {
      firstName: input.shortName ?? input.name.split(' ').pop() ?? '',
      middleName: null as string | null,
      lastName: input.name.split(' ')[0] ?? '',
      email: input.email,
      password: 'ChangeMe@2026', // placeholder — BE bắt buộc có password
      roleCodes: [ROLE_BE_CODE[input.role]],
      departmentCodes: input.department ? [DEPT_BE_CODE[input.department]] : [],
      status: input.status.toUpperCase(),
    };
    const be = await httpClient.post<BeUser>('/users', body);
    return mapBeUserToFe(be);
  },

  updateUser: async (id, input) => {
    const body: Record<string, unknown> = {};
    if (input.email) body.email = input.email;
    if (input.name) {
      const parts = input.name.split(' ');
      body.lastName = parts[0];
      body.firstName = parts[parts.length - 1];
      if (parts.length > 2) body.middleName = parts.slice(1, -1).join(' ');
    }
    if (input.role) body.roleCodes = [ROLE_BE_CODE[input.role]];
    if (input.department !== undefined) {
      body.departmentCodes = input.department ? [DEPT_BE_CODE[input.department]] : [];
    }
    if (input.status) body.status = input.status.toUpperCase();
    const be = await httpClient.patch<BeUser>(`/users/${id}`, body);
    return mapBeUserToFe(be);
  },

  setUserStatus: async (id, status) => {
    // BE dùng 2 endpoint riêng: POST /users/:id/lock và POST /users/:id/unlock
    let be: BeUser;
    if (status === 'locked') {
      be = await httpClient.post<BeUser>(`/users/${id}/lock`);
    } else if (status === 'active') {
      be = await httpClient.post<BeUser>(`/users/${id}/unlock`);
    } else {
      // 'inactive' — BE chưa có endpoint riêng, dùng lock tạm
      be = await httpClient.post<BeUser>(`/users/${id}/lock`);
    }
    return mapBeUserToFe(be);
  },

  getPermissionMatrix: () => httpClient.get('/catalog/permissions'),

  savePermissionChanges: (changes) => httpClient.put('/catalog/permissions', { changes }),

  listAuditLogs: (filter) =>
    httpClient.get('/admin/audit-logs', {
      actorId: filter?.actorId,
      area: filter?.area,
      from: filter?.from,
      to: filter?.to,
      result: filter?.result,
    }),
};
