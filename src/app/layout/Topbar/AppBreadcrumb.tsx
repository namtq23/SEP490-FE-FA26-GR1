import { Fragment } from 'react';
import { Link, useMatches } from 'react-router';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { useBreadcrumbTrail, useCurrentBreadcrumbLabel } from '@/lib/breadcrumb-label';
import { useLanguage } from '@/lib/i18n';
import { isRouteHandle } from '../../router/route-handle';
import { useBreadcrumbOrigin } from './use-breadcrumb-origin';

/**
 * Breadcrumb trên topbar: bắt đầu bằng màn sidebar (hoặc màn sidebar người dùng đi từ đó vào),
 * màn đang mở tô đậm màu thương hiệu, các mục ngăn bằng `/`.
 * Nhãn lấy từ `handle.crumb` của các route khớp; mục cuối và mục giữa có thể đổi thành tên thực thể.
 */
export function AppBreadcrumb() {
  const matches = useMatches();
  const override = useCurrentBreadcrumbLabel();
  const trail = useBreadcrumbTrail();
  const origin = useBreadcrumbOrigin();
  const { t } = useLanguage();

  const routeCrumbs = matches
    .filter((m) => isRouteHandle(m.handle) && m.handle.crumb)
    .map((m) => ({ id: m.id, to: m.pathname, label: (m.handle as { crumb: string }).crumb }))
    .filter((c, i, all) => all.findIndex((x) => x.to === c.to) === i);
  // Vào trang chi tiết từ màn sidebar khác → màn đó thay cho mục đầu.
  const crumbs =
    origin && routeCrumbs.length > 1
      ? [
          { id: `origin-${origin.key}`, to: origin.to, label: t.nav.items[origin.key] ?? origin.label },
          ...routeCrumbs.slice(1),
        ]
      : routeCrumbs;

  if (!crumbs.length) return null;
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap gap-2 text-body sm:gap-2.5">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={c.id}>
              {i > 0 && (
                <BreadcrumbSeparator className="text-ink-3/60 select-none">
                  <span aria-hidden>/</span>
                </BreadcrumbSeparator>
              )}
              <BreadcrumbItem className={last ? 'min-w-0' : 'shrink-0'}>
                {last ? (
                  <BreadcrumbPage className="block truncate font-semibold text-primary-ink">
                    {override ?? trail[c.to] ?? c.label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild className="text-ink-3 hover:text-ink">
                    <Link to={c.to}>{trail[c.to] ?? c.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
