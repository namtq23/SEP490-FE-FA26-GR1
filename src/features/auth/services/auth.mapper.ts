import { DEFAULT_PERMISSION_MATRIX } from '@/lib/permission-matrix';
import type { Department, Role } from '@/types/common';
import type { User, UserStatus } from '@/features/admin/services/user.types';
import type { AuthSession } from './auth.service';

/** `GET /auth/me` của BE. */
export interface MeResponse {
  id: number;
  employeeCode: string;
  /** DB 57 bảng: user cũ chỉ có full_name → first/last có thể null. */
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  email: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  roles: { id: number; code: string; name: string }[];
  departments: { id: number; code: string; name: string }[];
  permissions: string[];
}

/** `POST /auth/login` của BE. */
export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

const ROLE_BY_CODE: Record<string, Role> = {
  TONG_QUAN: 'department_head',
  QUAN_LY: 'manager',
  NHAN_VIEN_GIA: 'staff',
  QUAN_TRI: 'admin',
  SALE: 'seller',
};

/** FE chỉ có 1 vai trò/người: lấy vai trò cao nhất theo thứ tự này (vd QUAN_TRI + SALE → admin). */
const ROLE_PRIORITY: Role[] = ['department_head', 'manager', 'staff', 'admin', 'seller'];

const DEPARTMENT_BY_CODE: Record<string, Department> = {
  LUU_TRU: 'accommodation',
  NHA_HANG_CANH_DIEM: 'restaurant_attraction',
  XE_VISA: 'vehicle_visa',
};

const STATUS_BY_CODE: Record<string, UserStatus> = { ACTIVE: 'active', LOCKED: 'locked' };

export function toUser(me: MeResponse): User {
  const roles = me.roles.map((r) => ROLE_BY_CODE[r.code]).filter(Boolean);
  const role = ROLE_PRIORITY.find((r) => roles.includes(r)) ?? 'seller';
  const department = me.departments.map((d) => DEPARTMENT_BY_CODE[d.code]).find(Boolean) ?? null;
  const name = [me.lastName, me.middleName, me.firstName].filter(Boolean).join(' ') || me.employeeCode;
  return {
    id: String(me.id),
    name,
    shortName: me.firstName ?? name,
    email: me.email,
    role,
    department,
    title: me.roles.map((r) => r.name).join(' · '),
    status: STATUS_BY_CODE[me.status] ?? 'inactive',
    isDemoPrimary: false,
    createdAt: me.createdAt,
    employeeCode: me.employeeCode,
    lastLoginAt: me.lastLoginAt ?? undefined,
  };
}

/** Quyền menu/route vẫn theo ma trận vai trò của FE; `permissions` giữ mã quyền BE để dùng dần. */
export function toSession(me: MeResponse): AuthSession {
  return { user: toUser(me), permissionMatrix: DEFAULT_PERMISSION_MATRIX, permissions: me.permissions };
}
