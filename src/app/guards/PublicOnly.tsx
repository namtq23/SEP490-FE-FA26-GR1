import { Navigate, Outlet, useLocation } from 'react-router';
import type { Permission } from '@/lib/permissions';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { resolveReturnTo } from '../router/route-access';
import { AppLoading } from './AppLoading';

interface PublicOnlyProps {
  /** Người đang đăng nhập mở được `path` không (xét theo cây route). */
  canOpen: (path: string, can: (permission: Permission) => boolean) => boolean;
}

/**
 * Trang đăng nhập: đã đăng nhập thì về trang đang mở dở — chỉ khi người vừa đăng nhập xem được trang đó —
 * hoặc trang đích của vai trò.
 */
export function PublicOnly({ canOpen }: PublicOnlyProps) {
  const { user, isLoading } = useAuth();
  const { landing, can } = usePermissions();
  const from = (useLocation().state as { from?: string } | null)?.from;
  if (isLoading) return <AppLoading />;
  if (user) return <Navigate to={resolveReturnTo(from, landing, (path) => canOpen(path, can))} replace />;
  return <Outlet />;
}
