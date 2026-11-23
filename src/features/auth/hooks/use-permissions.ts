import { useCallback, useMemo } from 'react';
import { can as canFn, type Permission, type PermissionContext } from '@/lib/permissions';
import { landingPath } from '../utils/landing';
import { useAuth } from './use-auth';

/**
 * Quyền của người đang đăng nhập theo ma trận đang lưu (Quản trị chỉnh được → UI đổi theo).
 * Dùng cho menu, route, nút và phím tắt.
 */
export function usePermissions() {
  const { user, permissionMatrix, permissionCodes } = useAuth();
  const matrix = permissionMatrix ?? undefined;
  const can = useCallback(
    (permission: Permission, ctx: Omit<PermissionContext, 'matrix'> = {}) =>
      canFn(user, permission, { ...ctx, matrix }),
    [user, matrix],
  );
  const landing = useMemo(() => landingPath(user, matrix), [user, matrix]);
  return { user, can, landing, matrix, codes: permissionCodes };
}
