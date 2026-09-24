import type { UserSession, Role } from '@/types/common';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResponse {
  token: string;
  user: UserSession;
  expiresIn?: number;
}

export interface DemoAccount {
  role: Role;
  name: string;
  email: string;
  password: string;
  roleTitle: string;
  department: string;
  avatarText: string;
  badgeVariant: 'info' | 'primary' | 'warning' | 'default' | 'success';
  description: string;
  suggestedRoute: string;
}

export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthResponse>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<UserSession | null>;
  switchRole(role: Role): Promise<UserSession>;
}
