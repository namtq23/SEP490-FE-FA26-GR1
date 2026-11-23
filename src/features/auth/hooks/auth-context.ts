import { createContext } from 'react';
import type { PermissionMatrix } from '@/lib/permission-matrix';
import type { Id } from '@/types/common';
import type { User } from '@/features/admin/services/user.types';
import type { LoginCredentials } from '../services/auth.service';

export interface AuthContextValue {
  user: User | null;
  permissionMatrix: PermissionMatrix | null;
  /** Mã quyền BE hiệu lực (gồm quyền riêng do Quản trị cấp/bớt); null ở chế độ mock. */
  permissionCodes: string[] | null;
  isLoading: boolean;
  /** Phiên vừa kết thúc do bấm "Đăng xuất" (không nhớ trang đang mở cho lần đăng nhập sau). */
  signedOut: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  loginAs: (userId: Id) => Promise<User>;
  logout: () => Promise<void>;
  /** Yêu cầu gửi link đặt lại mật khẩu qua email. */
  forgotPassword: (email: string) => Promise<void>;
  /** Đặt lại mật khẩu bằng token từ link trong email. */
  resetPassword: (token: string, newPassword: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
