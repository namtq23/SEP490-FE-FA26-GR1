import { USE_MOCK } from '@/lib/config';
import type { PermissionMatrix } from '@/lib/permission-matrix';
import type { Id } from '@/types/common';
import type { User } from '@/features/admin/services/user.types';
import { authApi } from './auth.api';
import { authMock } from './auth.mock';

/** Phiên hiện tại: người dùng + ma trận quyền đang hiệu lực (điều khiển menu, route, nút). */
export interface AuthSession {
  user: User;
  permissionMatrix: PermissionMatrix;
  /** Mã quyền BE hiệu lực (`/auth/me` → permissions); mock không có → null. */
  permissionCodes?: string[] | null;
}

export interface LoginCredentials {
  login: string;
  password: string;
}

export interface AuthService {
  /** null khi chưa đăng nhập. */
  getSession(): Promise<AuthSession | null>;
  /** Đăng nhập bằng mã nhân viên/email và mật khẩu qua API backend */
  login(credentials: LoginCredentials): Promise<AuthSession>;
  /** Đăng nhập demo bằng thẻ tài khoản (không mật khẩu). Từ chối nếu bị khoá/ngưng. */
  loginAs(userId: Id): Promise<AuthSession>;
  logout(): Promise<void>;
  /** Yêu cầu gửi link đặt lại mật khẩu qua email (quên mật khẩu). */
  forgotPassword(email: string): Promise<void>;
  /** Đặt lại mật khẩu bằng token từ link trong email. */
  resetPassword(token: string, newPassword: string): Promise<void>;
  /** Tài khoản hiện ở trang đăng nhập (kể cả bị khoá — hiện mờ). */
  listDemoAccounts(): Promise<User[]>;
  /** "Khôi phục dữ liệu mẫu" — mọi thay đổi trong phiên demo sẽ mất. */
  resetDemoData(): Promise<void>;
}

export const authService: AuthService = USE_MOCK ? authMock : authApi;
