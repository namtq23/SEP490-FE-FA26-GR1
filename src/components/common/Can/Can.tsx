import type { ReactNode } from 'react';
import type { Permission, PermissionContext } from '@/lib/permissions';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

interface CanProps extends Omit<PermissionContext, 'matrix'> {
  permission: Permission;
  children: ReactNode;
  /** Hiện thay thế khi thiếu quyền (mặc định ẩn hẳn — không hiện nút rồi chặn 403). */
  fallback?: ReactNode;
}

/** Ẩn/hiện theo quyền — cùng nguồn `can()` với menu và route. */
export function Can({ permission, children, fallback = null, ...ctx }: CanProps) {
  const { can } = usePermissions();
  return <>{can(permission, ctx) ? children : fallback}</>;
}
