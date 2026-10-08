import { createContext } from 'react';
import type { PermissionMatrix } from '@/lib/permission-matrix';
import type { Id } from '@/types/common';
import type { User } from '@/features/admin/services/user.types';

export interface AuthContextValue {
  user: User | null;
  permissionMatrix: PermissionMatrix | null;
  isLoading: boolean;
  /** Phiên vừa kết thúc do bấm "Đăng xuất" (không nhớ trang đang mở cho lần đăng nhập sau). */
  signedOut: boolean;
  loginAs: (userId: Id) => Promise<User>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
