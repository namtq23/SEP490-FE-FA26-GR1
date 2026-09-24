import { createContext, useContext } from 'react';
import type { UserSession, Role } from '@/types/common';
import type { LoginCredentials } from '@/features/auth/services/auth.types';

export interface AuthContextValue {
  user: UserSession;
  isAuthenticated: boolean;
  token: string | null;
  setUser: (user: UserSession) => void;
  login: (credentials: LoginCredentials) => Promise<UserSession>;
  logout: () => Promise<void>;
  switchRole: (role: Role) => Promise<void>;
}

export const MOCK_USERS: Record<Role, UserSession> = {
  staff: {
    id: 'u-staff-01',
    name: 'Nguyễn Văn A',
    email: 'staff.luutru@travelerp.vn',
    role: 'staff',
    department: 'Nhân viên Lưu trú (Nhập giá)',
  },
  manager: {
    id: 'u-mgr-01',
    name: 'Trần Thị Bích',
    email: 'manager.luutru@travelerp.vn',
    role: 'manager',
    department: 'Quản lý Lưu trú (Duyệt giá)',
  },
  department_head: {
    id: 'u-head-01',
    name: 'Lê Hoàng Long',
    email: 'head.luutru@travelerp.vn',
    role: 'department_head',
    department: 'Trưởng bộ phận Lưu trú',
  },
  seller: {
    id: 'u-seller-01',
    name: 'Phạm Minh Tuấn',
    email: 'sales.tour@travelerp.vn',
    role: 'seller',
    department: 'Kinh doanh & Báo giá Tour',
  },
  admin: {
    id: 'u-admin-01',
    name: 'Quản trị viên Hệ thống',
    email: 'admin@travelerp.vn',
    role: 'admin',
    department: 'Quản trị Hệ thống',
  },
};

export const defaultUser: UserSession = MOCK_USERS.staff;

export const AuthContext = createContext<AuthContextValue>({
  user: defaultUser,
  isAuthenticated: false,
  token: null,
  setUser: () => {},
  login: async () => defaultUser,
  logout: async () => {},
  switchRole: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
