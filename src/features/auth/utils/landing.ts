import { can, type PermissionSubject } from '@/lib/permissions';
import type { PermissionMatrix } from '@/lib/permission-matrix';

/**
 * Trang đích theo vai trò (EXPERIENCE › Trang đích): Quản trị → Người dùng; vai trò khác → Việc của tôi.
 * Nếu ma trận bị đổi khiến mục đó ẩn, rơi về mục đầu tiên còn xem được — không bao giờ dẫn tới 403.
 */
export function landingPath(user: PermissionSubject | null | undefined, matrix?: PermissionMatrix): string {
  if (!user) return '/login';
  const ctx = { matrix };
  if (user.role === 'admin' && can(user, 'admin.view', ctx)) return '/admin/users';
  const candidates: [Parameters<typeof can>[1], string][] = [
    ['my_work.view', '/'],
    ['admin.view', '/admin/users'],
    ['quotes.view', '/quotes'],
    ['price_sheets.view', '/price-sheets'],
    ['rates.view', '/rates'],
    ['suppliers.view', '/suppliers'],
    ['catalog.view', '/settings/seasons'],
    ['audit.view', '/admin/audit-log'],
  ];
  return candidates.find(([p]) => can(user, p, ctx))?.[1] ?? '/403';
}
