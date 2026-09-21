import { httpClient } from '@/services/httpClient';
import type { Role, UserSession } from '@/types/common';
import type { AuthService, AuthResponse, LoginCredentials } from './auth.types';

export const authApiService: AuthService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return httpClient<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  async logout(): Promise<void> {
    await httpClient<void>('/auth/logout', {
      method: 'POST',
    });
  },

  async getCurrentUser(): Promise<UserSession | null> {
    try {
      return await httpClient<UserSession>('/auth/me');
    } catch {
      return null;
    }
  },

  async switchRole(role: Role): Promise<UserSession> {
    return httpClient<UserSession>('/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  },
};
