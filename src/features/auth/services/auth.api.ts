import { matrixFromCodes } from '@/lib/permission-from-codes';
import { httpClient } from '@/lib/http-client';
import {
  clearSession,
  getAuthToken,
  notifySessionExpired,
  setAuthToken,
  setSessionUserId,
} from '@/lib/session';
import type { Department, Role } from '@/types/common';
import type { User, UserStatus } from '@/features/admin/services/user.types';
import { DEV_PASSWORD, devLoginFor } from '../utils/dev-login';
import { authMock } from './auth.mock';
import type { AuthService, AuthSession, LoginCredentials } from './auth.service';

interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

interface RefItem {
  id: number;
  code: string;
  name: string;
}

export interface BackendMeResponse {
  id: number;
  employeeCode: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  roles: RefItem[];
  departments: RefItem[];
  permissions: string[];
}

export function mapBackendUserToFrontend(me: BackendMeResponse): User {
  let role: Role = 'seller';
  if (me.roles.some((r) => r.code === 'QUAN_TRI')) role = 'admin';
  else if (me.roles.some((r) => r.code === 'TONG_QUAN')) role = 'department_head';
  else if (me.roles.some((r) => r.code === 'TRUONG_BP_SALE')) role = 'sales_head';
  else if (me.roles.some((r) => r.code === 'QUAN_LY')) role = 'manager';
  else if (me.roles.some((r) => r.code === 'NHAN_VIEN_GIA')) role = 'staff';
  else if (me.roles.some((r) => r.code === 'SALE')) role = 'seller';

  let department: Department | null = null;
  if (me.departments.some((d) => d.code === 'LUU_TRU')) department = 'accommodation';
  else if (me.departments.some((d) => d.code === 'NHA_HANG_CANH_DIEM')) department = 'restaurant_attraction';
  else if (me.departments.some((d) => d.code === 'XE_VISA')) department = 'vehicle_visa';

  let status: UserStatus = 'active';
  if (me.status === 'LOCKED') status = 'locked';
  else if (me.status === 'INACTIVE') status = 'inactive';

  const nameParts = [me.lastName, me.middleName, me.firstName].filter(Boolean);
  const fullName = nameParts.join(' ').trim();

  return {
    id: String(me.id),
    name: fullName || me.employeeCode,
    shortName: me.firstName || me.employeeCode,
    email: me.email,
    role,
    department,
    title: me.roles.map((r) => r.name).join(' · '),
    status,
    isDemoPrimary: true,
    createdAt: me.createdAt,
    employeeCode: me.employeeCode,
    lastLoginAt: me.lastLoginAt ?? undefined,
  };
}

export const authApi: AuthService = {
  getSession: async (): Promise<AuthSession | null> => {
    const token = getAuthToken();
    if (!token) return null;
    try {
      const me = await httpClient.get<BackendMeResponse>('/auth/me');
      const user = mapBackendUserToFrontend(me);
      if (user.status !== 'active') {
        notifySessionExpired();
        return null;
      }
      setSessionUserId(user.id);
      return {
        user,
        // Menu, route, nút theo quyền BE thật (quản trị chỉnh ở màn Vai trò & quyền).
        permissionMatrix: matrixFromCodes(user.role, me.permissions ?? []),
        permissionCodes: me.permissions ?? [],
      };
    } catch {
      notifySessionExpired();
      return null;
    }
  },

  login: async (credentials: LoginCredentials): Promise<AuthSession> => {
    const res = await httpClient.post<LoginResponse>('/auth/login', credentials);
    setAuthToken(res.accessToken);
    const session = await authApi.getSession();
    if (!session) {
      clearSession();
      throw new Error('Chưa lấy được thông tin tài khoản sau đăng nhập');
    }
    return session;
  },

  /** Thẻ demo (người dùng mock) → đăng nhập tài khoản dev BE cùng vai trò + bộ phận. */
  loginAs: async (userId: string): Promise<AuthSession> => {
    const user = (await authMock.listDemoAccounts()).find((u) => u.id === userId);
    const login = user ? devLoginFor(user) : null;
    if (!login) throw new Error('Tài khoản demo này chưa có tài khoản tương ứng ở máy chủ');
    return authApi.login({ login, password: DEV_PASSWORD });
  },

  logout: async (): Promise<void> => {
    clearSession();
  },

  forgotPassword: async (email: string): Promise<void> => {
    await httpClient.post<{ message: string }>('/auth/forgot-password', { email });
  },

  resetPassword: async (token: string, newPassword: string): Promise<void> => {
    await httpClient.post<{ message: string }>('/auth/reset-password', { token, newPassword });
  },

  listDemoAccounts: () => authMock.listDemoAccounts(),

  resetDemoData: () => authMock.resetDemoData(),
};
