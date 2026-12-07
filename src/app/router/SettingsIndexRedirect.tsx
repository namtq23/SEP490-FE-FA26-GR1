import { Navigate } from 'react-router';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

/** /settings → Mùa nếu xem được danh mục nền, không thì Hình nền (mọi vai trò đều có). */
export function SettingsIndexRedirect() {
  const { can } = usePermissions();
  return <Navigate to={can('catalog.view') ? 'seasons' : 'backdrop'} replace />;
}
