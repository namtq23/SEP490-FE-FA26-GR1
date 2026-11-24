import { Link, useLocation } from 'react-router';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useApprovalQueue } from '@/features/approvals/hooks/use-approvals';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { isVisaTransport } from '@/features/group-operations/role-access';
import { httpClient } from '@/lib/http-client';
import type { VisaPrice } from '@/features/transport-pricing/visa-price.types';
import { isNavActive, type NavItem } from '../../router/nav-config';

interface SidebarNavItemProps {
  item: NavItem;
  to: string;
  collapsed: boolean;
}

/** Số bảng giá chờ duyệt. Chỉ mount trong mục Duyệt giá, mục này chỉ hiện với người có quyền xem hàng đợi. */
function PendingApprovals({ collapsed }: { collapsed: boolean }) {
  const { user } = usePermissions();
  const scoped = isVisaTransport(user);
  const visa = useQuery({
    queryKey: ['internal-visa-rates', user?.id],
    queryFn: () => httpClient.get<VisaPrice[]>('/internal-visa-rates'),
    enabled: scoped,
    refetchInterval: 15000,
  });
  const { data } = useApprovalQueue();
  const { t } = useLanguage();
  const n = scoped
    ? (data?.filter((r) => r.sheet.serviceType === 'vehicle').length ?? 0) +
      (visa.data?.filter((r) => r.status === 'PENDING').length ?? 0)
    : (data?.length ?? 0);
  if (!n) return null;
  const label = t.nav.pending(n);
  if (collapsed) {
    return (
      <span
        role="status"
        aria-label={label}
        className="absolute top-1 right-1 size-2 rounded-full bg-gold ring-2 ring-sheet"
      />
    );
  }
  return (
    <span
      role="status"
      aria-label={label}
      className="ml-auto min-w-5 rounded-full bg-gold-wash px-1.5 text-center text-caption leading-5 font-semibold text-gold-ink tabular-nums"
    >
      {n > 99 ? '99+' : n}
    </span>
  );
}

/** Mục menu: đang chọn = nền xanh nhạt, chữ và icon màu thương hiệu. */
export function SidebarNavItem({ item, to, collapsed }: SidebarNavItemProps) {
  const { pathname } = useLocation();
  const active = isNavActive(item, pathname);
  const Icon = item.icon;
  const { t } = useLanguage();
  const label = t.nav.items[item.key] ?? item.label;
  const showBadge = item.key === 'approvals';
  const link = (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      aria-keyshortcuts={item.shortcut ? `g ${item.shortcut}` : undefined}
      className={cn(
        'group/nav relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-body font-medium text-ink-2 transition-colors hover:bg-sheet-2 hover:text-ink',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
        collapsed && 'mx-auto w-10 justify-center px-0',
        active && 'bg-primary-wash font-semibold text-primary-ink hover:bg-primary-wash',
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          'size-[18px] shrink-0 transition-colors',
          active ? 'text-primary' : 'text-ink-3 group-hover/nav:text-ink-2',
        )}
        strokeWidth={active ? 2 : 1.75}
      />
      {!collapsed && <span className="truncate">{label}</span>}
      {showBadge && <PendingApprovals collapsed={collapsed} />}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
