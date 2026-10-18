import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onUnauthorized } from '@/lib/http-client';
import type { Id } from '@/types/common';
import { AuthContext, type AuthContextValue } from '../../hooks/auth-context';
import { authKeys } from '../../hooks/auth-keys';
import { authService, type AuthSession, type LoginCredentials } from '../../services/auth.service';

/** Phiên đăng nhập (demo hoặc JWT) + ma trận quyền; đổi quyền/khoá tài khoản trong kho → phiên nạp lại. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: authKeys.session,
    queryFn: authService.getSession,
    staleTime: Infinity,
  });

  const [signedOut, setSignedOut] = useState(false);

  /** Bỏ dữ liệu của phiên trước (giữ query phiên để AuthProvider vẫn theo dõi). */
  const resetData = useCallback(
    (next: AuthSession | null) => {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== authKeys.all[0] });
      queryClient.setQueryData(authKeys.session, next);
    },
    [queryClient],
  );

  // Token hết hạn (API trả 401) → xoá phiên; RequireAuth tự chuyển về /login.
  useEffect(() => {
    onUnauthorized(() => resetData(null));
    return () => onUnauthorized(null);
  }, [resetData]);

  const enter = useCallback(
    (next: AuthSession) => {
      resetData(next);
      setSignedOut(false);
      return next.user;
    },
    [resetData],
  );

  const login = useCallback(
    async (credentials: LoginCredentials) => enter(await authService.login(credentials)),
    [enter],
  );
  const loginAs = useCallback(async (userId: Id) => enter(await authService.loginAs(userId)), [enter]);

  /** Chỉ xoá phiên; RequireAuth tự chuyển về /login và không mang theo trang đang mở. */
  const logout = useCallback(async () => {
    await authService.logout();
    setSignedOut(true);
    resetData(null);
  }, [resetData]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.data?.user ?? null,
      permissionMatrix: session.data?.permissionMatrix ?? null,
      permissions: session.data?.permissions ?? [],
      isLoading: session.isLoading,
      signedOut,
      login,
      loginAs,
      logout,
    }),
    [session.data, session.isLoading, signedOut, login, loginAs, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
