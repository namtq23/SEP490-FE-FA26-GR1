import { MOCK_DELAY_MS } from '@/services/config';
import type { Role, UserSession } from '@/types/common';
import type { AuthService, AuthResponse, LoginCredentials } from './auth.types';
import { DEMO_ACCOUNTS, DEFAULT_DEMO_PASSWORD } from '../mocks/auth.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

const STORAGE_KEY = 'erp_travel_auth_session';

export const authMockService: AuthService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    await delay();

    const normalizedEmail = credentials.email.trim().toLowerCase();
    const account = DEMO_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === normalizedEmail
    );

    // Kiểm tra mật khẩu demo (mặc định 123456)
    if (credentials.password !== DEFAULT_DEMO_PASSWORD) {
      throw new Error('Email hoặc mật khẩu không chính xác. (Mật khẩu tài khoản mẫu là 123456)');
    }

    let user: UserSession;

    if (account) {
      user = {
        id: `u-${account.role}-01`,
        name: account.name,
        email: account.email,
        role: account.role,
        department: account.department,
      };
    } else {
      // Cho phép đăng nhập bất kỳ email nào với role staff nếu đúng password 123456
      user = {
        id: `u-custom-${Date.now()}`,
        name: normalizedEmail.split('@')[0] ?? 'Người dùng',
        email: normalizedEmail,
        role: 'staff',
        department: 'Nhân viên (Khách thử nghiệm)',
      };
    }

    const token = `mock-jwt-token-${user.role}-${Date.now()}`;
    const response: AuthResponse = {
      token,
      user,
      expiresIn: 86400, // 24h
    };

    const storage = credentials.rememberMe ? localStorage : sessionStorage;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(response));
    } catch {
      // Ignore quota error
    }

    return response;
  },

  async logout(): Promise<void> {
    await delay(150);
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  },

  async getCurrentUser(): Promise<UserSession | null> {
    await delay(100);
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthResponse;
      return parsed.user ?? null;
    } catch {
      return null;
    }
  },

  async switchRole(role: Role): Promise<UserSession> {
    await delay(150);
    const account = DEMO_ACCOUNTS.find((a) => a.role === role) ?? DEMO_ACCOUNTS[0];
    const user: UserSession = {
      id: `u-${account.role}-01`,
      name: account.name,
      email: account.email,
      role: account.role,
      department: account.department,
    };

    const token = `mock-jwt-token-${user.role}-${Date.now()}`;
    const response: AuthResponse = {
      token,
      user,
      expiresIn: 86400,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(response));
    } catch {
      // Ignore
    }

    return user;
  },
};
