import { matchRoutes, type RouteObject } from 'react-router';
import type { Permission } from '@/lib/permissions';

/**
 * Quyền mở route nằm ngay trong `handle.anyOf` của nhánh có RequirePermission (routes.tsx gắn cả hai cùng
 * lúc qua `guarded()`), nên kiểm "URL này người dùng có mở được không" mà không lặp lại bảng đường dẫn.
 */
export interface GuardHandle {
  anyOf: Permission[];
}

function isGuardHandle(value: unknown): value is GuardHandle {
  return typeof value === 'object' && value !== null && Array.isArray((value as GuardHandle).anyOf);
}

/** Mở được `path` khi mọi nhánh khớp có RequirePermission đều thoả ít nhất một quyền. */
export function canOpenPath(
  routes: RouteObject[],
  path: string,
  can: (permission: Permission) => boolean,
): boolean {
  const pathname = path.split(/[?#]/)[0] || '/';
  const matches = matchRoutes(routes, pathname);
  if (!matches) return false;
  return matches.every(({ route }) => !isGuardHandle(route.handle) || route.handle.anyOf.some(can));
}

/** Trang không bao giờ là đích "quay lại" sau đăng nhập. */
const NEVER_RETURN_TO = ['/login', '/403'];

/**
 * Đích sau đăng nhập: trang đang mở dở (`from`) chỉ khi đó là đường dẫn nội bộ người vừa đăng nhập xem được;
 * ngược lại về trang đích của vai trò — không bao giờ rơi vào 403 vì trang của người dùng trước.
 */
export function resolveReturnTo(
  from: string | null | undefined,
  landing: string,
  canOpen: (path: string) => boolean,
): string {
  if (!from || !from.startsWith('/') || from.startsWith('//')) return landing;
  const pathname = from.split(/[?#]/)[0];
  if (NEVER_RETURN_TO.includes(pathname)) return landing;
  return canOpen(from) ? from : landing;
}

/**
 * Trang cần nhớ khi phiên mất: chủ động "Đăng xuất" thì không nhớ gì (người đăng nhập kế tiếp có thể là
 * người khác); phiên hết/bị khoá giữa chừng thì nhớ để quay lại sau khi đăng nhập.
 */
export function returnToOnSessionEnd(currentPath: string, signedOut: boolean): string | undefined {
  return signedOut ? undefined : currentPath;
}
