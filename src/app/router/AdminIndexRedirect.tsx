import { Navigate } from 'react-router';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ForbiddenPage } from '../pages/ForbiddenPage';

/** /admin → Người dùng (chỉ vai trò Quản trị vào được khu vực này). */
export function AdminIndexRedirect() {
  const { can } = usePermissions();
  if (can('admin.view')) return <Navigate to="users" replace />;
  return <ForbiddenPage />;
}
