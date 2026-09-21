import { useState, useCallback } from 'react';
import { useAuth } from '@/app/authContext';
import type { LoginCredentials } from '../services/auth.types';

export function useAuthSession() {
  const { user, isAuthenticated, token, login, logout, switchRole, setUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = useCallback(
    async (credentials: LoginCredentials) => {
      setIsLoading(true);
      setError(null);
      try {
        const loggedUser = await login(credentials);
        return loggedUser;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Đăng nhập không thành công. Vui lòng thử lại.';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [login]
  );

  const handleLogout = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await logout();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Đăng xuất không thành công.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    user,
    isAuthenticated,
    token,
    isLoading,
    error,
    login: handleLogin,
    logout: handleLogout,
    switchRole,
    setUser,
    clearError,
  };
}
