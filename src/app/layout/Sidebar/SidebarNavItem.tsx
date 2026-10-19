import { Link, useLocation } from 'react-router';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { isNavActive, type NavItem } from '../../router/nav-config';

interface SidebarNavItemProps {
  item: NavItem;
  to: string;
  collapsed: boolean;
}

/** Mục menu: đang chọn = nền primary-wash, chữ primary-ink, vạch dọc trái 2px teal. */
export function SidebarNavItem({ item, to, collapsed }: SidebarNavItemProps) {
  const { pathname } = useLocation();
  const active = isNavActive(item, pathname);
  const Icon = item.icon;
  const link = (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        'flex h-row items-center gap-2.5 border-l-2 border-transparent px-3 text-body text-ink-2 transition-colors hover:bg-sheet-2 hover:text-ink',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        collapsed && 'justify-center px-0',
        active &&
          'border-primary bg-primary-wash font-semibold text-primary-ink hover:bg-primary-wash hover:text-primary-ink',
      )}
    >
      <Icon
        aria-hidden
        className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-ink-3')}
        strokeWidth={1.5}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}
