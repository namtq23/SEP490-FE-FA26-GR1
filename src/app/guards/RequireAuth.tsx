import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { returnToOnSessionEnd } from '../router/route-access';
import { AppLoading } from './AppLoading';

/**
 * Chưa đăng nhập → /login. Phiên mất giữa chừng thì nhớ trang đang mở để quay lại; bấm "Đăng xuất" thì
 * không nhớ (người đăng nhập tiếp có thể là người khác).
 */
export function RequireAuth() {
  const { user, isLoading, signedOut } = useAuth();
  const location = useLocation();
  if (isLoading) return <AppLoading />;
  if (!user) {
    const from = returnToOnSessionEnd(location.pathname + location.search, signedOut);
    return <Navigate to="/login" replace state={from ? { from } : null} />;
  }
  return <Outlet />;
}
