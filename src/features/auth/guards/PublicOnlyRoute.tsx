import { type ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/authContext';
import type { Role } from '@/types/common';

const ROLE_DEFAULT_ROUTES: Record<Role, string> = {
  staff: '/',
  manager: '/approval',
  department_head: '/department/dashboard',
  seller: '/seller/dashboard',
  admin: '/overview',
};

export interface PublicOnlyRouteProps {
  children?: ReactNode;
}

export function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated) {
    const targetRoute = ROLE_DEFAULT_ROUTES[user.role] ?? '/';
    return <Navigate to={targetRoute} replace />;
  }

  return <>{children ?? <Outlet />}</>;
}
