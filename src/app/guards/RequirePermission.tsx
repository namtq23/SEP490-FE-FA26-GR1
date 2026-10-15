import { Outlet } from 'react-router';
import type { Permission } from '@/lib/permissions';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ForbiddenPage } from '../pages/ForbiddenPage';

interface RequirePermissionProps {
  /** Cần ít nhất một trong các quyền. */
  anyOf: Permission[];
}

/** Gõ URL ngoài quyền → trang đơn "Bạn không có quyền xem mục này." (URL giữ nguyên). */
export function RequirePermission({ anyOf }: RequirePermissionProps) {
  const { can } = usePermissions();
  return anyOf.some((p) => can(p)) ? <Outlet /> : <ForbiddenPage />;
}
