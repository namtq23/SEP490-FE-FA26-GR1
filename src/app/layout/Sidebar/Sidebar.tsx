import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link } from 'react-router';
import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/button';
import { DEPARTMENT_LABELS, ROLE_LABELS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { visibleNav } from '../../router/nav-config';
import { SidebarNavItem } from './SidebarNavItem';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

/** Sidebar (DESIGN › sidebar): nhóm theo công việc, chỉ hiện mục có quyền; thu gọn thành icon ở < 1280px. */
export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { can, user, landing } = usePermissions();
  const groups = visibleNav((p) => can(p));

  return (
    <aside
      aria-label="Điều hướng chính"
      className={cn(
        'sticky top-0 flex h-screen shrink-0 flex-col border-r border-rule bg-sheet transition-[width]',
        collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
      )}
    >
      <div
        className={cn(
          'flex h-topbar items-center border-b border-rule',
          collapsed ? 'justify-center' : 'px-4',
        )}
      >
        <Link
          to={landing}
          aria-label="BBK Travel — về trang chính"
          className="rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
        >
          <BrandMark compact={collapsed} />
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {groups.map((group) => (
          <div key={group.label} className="mb-2">
            {!collapsed && <p className="px-4 pt-3 pb-1.5 text-label text-ink-3 uppercase">{group.label}</p>}
            <ul>
              {group.items.map((item) => (
                <li key={item.key}>
                  <SidebarNavItem item={item} to={item.to((p) => can(p))} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div
        className={cn(
          'flex items-center gap-2 border-t border-rule p-2',
          collapsed ? 'flex-col' : 'justify-between',
        )}
      >
        {!collapsed && user && (
          <span className="min-w-0 px-2 text-caption text-ink-3">
            <span className="block truncate font-semibold text-ink-2">{user.name}</span>
            <span className="block truncate">
              {ROLE_LABELS[user.role]}
              {user.department ? ` · ${DEPARTMENT_LABELS[user.department]}` : ''}
            </span>
          </span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggle}
          aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
    </aside>
  );
}
