import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { onSessionExpired } from '@/lib/session';
import type { Id } from '@/types/common';
import { AuthContext, type AuthContextValue } from '../../hooks/auth-context';
import { authKeys } from '../../hooks/auth-keys';
import { authService, type LoginCredentials } from '../../services/auth.service';

/** Phiên demo + ma trận quyền; đổi quyền/khoá tài khoản trong kho → phiên nạp lại. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: authKeys.session,
    queryFn: authService.getSession,
    staleTime: Infinity,
  });

  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    return onSessionExpired(() => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== authKeys.all[0] });
      queryClient.setQueryData(authKeys.session, null);
      setSignedOut(false);
      toast.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    });
  }, [queryClient]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const next = await authService.login(credentials);
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== authKeys.all[0] });
      queryClient.setQueryData(authKeys.session, next);
      setSignedOut(false);
      return next.user;
    },
    [queryClient],
  );

  const loginAs = useCallback(
    async (userId: Id) => {
      const next = await authService.loginAs(userId);
      // Bỏ dữ liệu của phiên trước (giữ query phiên để AuthProvider vẫn theo dõi).
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== authKeys.all[0] });
      queryClient.setQueryData(authKeys.session, next);
      setSignedOut(false);
      return next.user;
    },
    [queryClient],
  );

  /** Chỉ xoá phiên; RequireAuth tự chuyển về /login và không mang theo trang đang mở. */
  const logout = useCallback(async () => {
    await authService.logout();
    setSignedOut(true);
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== authKeys.all[0] });
    queryClient.setQueryData(authKeys.session, null);
  }, [queryClient]);

  const forgotPassword = useCallback((email: string) => authService.forgotPassword(email), []);

  const resetPassword = useCallback(
    (token: string, newPassword: string) => authService.resetPassword(token, newPassword),
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.data?.user ?? null,
      permissionMatrix: session.data?.permissionMatrix ?? null,
      permissionCodes: session.data?.permissionCodes ?? null,
      isLoading: session.isLoading,
      signedOut,
      login,
      loginAs,
      logout,
      forgotPassword,
      resetPassword,
    }),
    [session.data, session.isLoading, signedOut, login, loginAs, logout, forgotPassword, resetPassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
