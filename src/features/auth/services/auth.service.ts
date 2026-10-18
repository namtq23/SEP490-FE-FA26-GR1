import { isMock } from '@/lib/config';
import type { PermissionMatrix } from '@/lib/permission-matrix';
import type { Id } from '@/types/common';
import type { User } from '@/features/admin/services/user.types';
import { authApi } from './auth.api';
import { authMock } from './auth.mock';

/** Phiên hiện tại: người dùng + ma trận quyền đang hiệu lực (điều khiển menu, route, nút). */
export interface AuthSession {
  user: User;
  permissionMatrix: PermissionMatrix;
  /** Mã quyền BE (vd `supplier.manage`); chỉ có khi đăng nhập API thật. */
  permissions?: string[];
}

export interface LoginCredentials {
  /** Mã nhân viên hoặc email. */
  login: string;
  password: string;
}

export interface AuthService {
  /** null khi chưa đăng nhập. */
  getSession(): Promise<AuthSession | null>;
  /** Đăng nhập bằng mã nhân viên/email + mật khẩu (API thật). */
  login(credentials: LoginCredentials): Promise<AuthSession>;
  /** Đăng nhập demo bằng thẻ tài khoản (không mật khẩu). Từ chối nếu bị khoá/ngưng. */
  loginAs(userId: Id): Promise<AuthSession>;
  logout(): Promise<void>;
  /** Tài khoản hiện ở trang đăng nhập (kể cả bị khoá — hiện mờ). */
  listDemoAccounts(): Promise<User[]>;
  /** "Khôi phục dữ liệu mẫu" — mọi thay đổi trong phiên demo sẽ mất. */
  resetDemoData(): Promise<void>;
}

/** Trang đăng nhập: thẻ demo (mock) hay ô mật khẩu (API thật). */
export const AUTH_MODE: 'demo' | 'password' = isMock('auth') ? 'demo' : 'password';

export const authService: AuthService = isMock('auth') ? authMock : authApi;
