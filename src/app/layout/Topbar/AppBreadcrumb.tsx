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
import { isRouteHandle } from '../../router/route-handle';

/**
 * Breadcrumb từ `handle.crumb` của các route khớp; mục cuối và mục giữa có thể đổi thành tên thực thể.
 * Màn cấp 1 (chỉ 1 mục) không hiện: tiêu đề trang đã nói cùng chữ.
 */
export function AppBreadcrumb() {
  const matches = useMatches();
  const override = useCurrentBreadcrumbLabel();
  const trail = useBreadcrumbTrail();
  const crumbs = matches
    .filter((m) => isRouteHandle(m.handle) && m.handle.crumb)
    .map((m) => ({ id: m.id, to: m.pathname, label: (m.handle as { crumb: string }).crumb }))
    .filter((c, i, all) => all.findIndex((x) => x.to === c.to) === i);

  if (crumbs.length < 2) return null;
  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap text-caption">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={c.id}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className={last ? 'min-w-0' : 'shrink-0'}>
                {last ? (
                  <BreadcrumbPage className="block truncate font-medium text-ink">
                    {override ?? trail[c.to] ?? c.label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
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
