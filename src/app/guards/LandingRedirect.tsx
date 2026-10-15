import { Navigate } from 'react-router';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { MyWorkPage } from '@/features/dashboard/pages/MyWorkPage';

/** "/" = Việc của tôi; vai trò không có Việc của tôi (Quản trị) về trang đích của mình. */
export function LandingRedirect() {
  const { can, landing } = usePermissions();
  if (can('my_work.view')) return <MyWorkPage />;
  return <Navigate to={landing} replace />;
}
