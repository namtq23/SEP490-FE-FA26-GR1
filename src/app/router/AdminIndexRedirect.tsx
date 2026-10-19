import { Navigate } from 'react-router';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ForbiddenPage } from '../pages/ForbiddenPage';

/** /admin → Người dùng (Quản trị) hoặc Nhật ký (Tổng quản). */
export function AdminIndexRedirect() {
  const { can } = usePermissions();
  if (can('admin.view')) return <Navigate to="users" replace />;
  if (can('audit.view')) return <Navigate to="audit-log" replace />;
  return <ForbiddenPage />;
}
