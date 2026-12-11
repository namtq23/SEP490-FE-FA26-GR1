import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isNavActive, NAV_GROUPS, type NavItem } from '../../router/nav-config';

/** Màn sidebar người dùng đi từ đó vào trang chi tiết (vd Việc của tôi → một báo giá). */
export interface BreadcrumbOrigin {
  key: string;
  /** Nhãn tiếng Việt gốc; giao diện dịch qua t.nav.items[key]. */
  label: string;
  to: string;
}

const STORAGE_KEY = 'bbk.breadcrumb-origin';
const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
const navItemOf = (pathname: string) => NAV_ITEMS.find((i) => isNavActive(i, pathname));

function readStore(): Record<string, BreadcrumbOrigin> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, BreadcrumbOrigin>;
  } catch {
    return {};
  }
}

function writeStore(pathname: string, origin: BreadcrumbOrigin | null) {
  const store = readStore();
  if (origin) store[pathname] = origin;
  else delete store[pathname];
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

/**
 * Breadcrumb bắt đầu bằng màn sidebar người dùng thật sự đi từ đó. Mở báo giá từ "Việc của tôi" →
 * "Việc của tôi / BG-…" thay vì "Báo giá / BG-…". Đi sâu tiếp trong cùng khu vực thì giữ nguyên gốc;
 * Back/Forward và tải lại trang đọc lại gốc đã lưu theo đường dẫn (sessionStorage).
 */
export function useBreadcrumbOrigin(): BreadcrumbOrigin | null {
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const { can } = usePermissions();
  const prevPath = useRef<string | null>(null);
  const [origin, setOrigin] = useState<BreadcrumbOrigin | null>(() => readStore()[pathname] ?? null);

  useLayoutEffect(() => {
    const prev = prevPath.current;
    prevPath.current = pathname;
    if (prev === pathname) return;

    let next: BreadcrumbOrigin | null;
    if (prev === null || navType === 'POP') {
      next = readStore()[pathname] ?? null;
    } else {
      const from = navItemOf(prev);
      const here = navItemOf(pathname);
      // Màn sidebar (trang danh sách) luôn tự là gốc của nó; chỉ trang chi tiết mới mang gốc khác.
      const atRoot = !!here && (here.match.includes(pathname) || here.to((p) => can(p)) === pathname);
      if (!from || !here || atRoot) next = null;
      else if (from.key !== here.key) next = { key: from.key, label: from.label, to: from.to((p) => can(p)) };
      // Cùng khu vực: đi sâu từ trang đã có gốc thì kế thừa, còn lại theo khu vực hiện tại.
      else next = pathname.startsWith(`${prev}/`) ? (readStore()[prev] ?? null) : null;
      writeStore(pathname, next);
    }
    setOrigin(next);
  }, [pathname, navType, can]);

  return origin;
}
