import { useState, useEffect, useCallback, type ReactNode } from 'react';
import type { UserSession, Role } from '@/types/common';
import type { LoginCredentials, AuthResponse } from '@/features/auth/services/auth.types';
import { authService } from '@/features/auth/services/auth.service';
import { AuthContext, defaultUser, MOCK_USERS } from './authContext';

const STORAGE_KEY = 'erp_travel_auth_session';

export function AppProviders({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserSession>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AuthResponse;
        if (parsed.user) return parsed.user;
      }
    } catch {
      // Ignore
    }
    return defaultUser;
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AuthResponse;
        return parsed.token ?? null;
      }
    } catch {
      // Ignore
    }
    return null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AuthResponse;
        return Boolean(parsed.token && parsed.user);
      }
    } catch {
      // Ignore
    }
    return false;
  });

  const setUser = useCallback((newUser: UserSession) => {
    setUserState(newUser);
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AuthResponse;
        const updated = { ...parsed, user: newUser };
        if (localStorage.getItem(STORAGE_KEY)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } else {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  const login = useCallback(async (credentials: LoginCredentials): Promise<UserSession> => {
    const response = await authService.login(credentials);
    setUserState(response.user);
    setToken(response.token);
    setIsAuthenticated(true);
    return response.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUserState(defaultUser);
    setToken(null);
    setIsAuthenticated(false);
  }, []);

  const switchRole = useCallback(async (role: Role) => {
    try {
      const updatedUser = await authService.switchRole(role);
      setUserState(updatedUser);
    } catch {
      if (MOCK_USERS[role]) {
        setUser(MOCK_USERS[role]);
      }
    }
  }, [setUser]);

  // Đồng bộ trạng thái khi có thay đổi từ tab khác
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        if (!e.newValue) {
          setIsAuthenticated(false);
          setToken(null);
          setUserState(defaultUser);
        } else {
          try {
            const parsed = JSON.parse(e.newValue) as AuthResponse;
            if (parsed.user && parsed.token) {
              setUserState(parsed.user);
              setToken(parsed.token);
              setIsAuthenticated(true);
            }
          } catch {
            // Ignore
          }
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        token,
        setUser,
        login,
        logout,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
