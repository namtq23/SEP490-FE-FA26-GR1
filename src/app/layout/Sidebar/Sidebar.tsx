import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link } from 'react-router';
import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { visibleNav } from '../../router/nav-config';
import { SidebarAccount } from './SidebarAccount';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarSearch } from './SidebarSearch';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

/**
 * Sidebar: hộp sáng như tấm nội dung nhưng hơi trong (thoáng thấy ảnh nền), cách mép 8px. Chỉ hiện mục có
 * quyền; chân là khối tài khoản; thu gọn thành icon ở < 1280px.
 */
export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { can, landing, user } = usePermissions();
  const { t } = useLanguage();
  const groups = visibleNav((p) => can(p), user);

  return (
    <aside
      aria-label={t.nav.main}
      className={cn(
        'z-20 flex h-full shrink-0 p-2 pr-0 text-ink transition-[width] duration-300 ease-out',
        collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col rounded-xl glass-sidebar">
        <div className={cn('flex min-h-topbar items-center', collapsed ? 'justify-center' : 'px-4 py-3')}>
          <Link
            to={landing}
            aria-label={t.brand.home}
            className="block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <BrandMark compact={collapsed} />
          </Link>
        </div>
        <div className={cn('pt-3', collapsed ? 'px-2' : 'px-3')}>
          <SidebarSearch collapsed={collapsed} />
        </div>
        <nav className={cn('flex-1 overflow-y-auto pt-3 pb-2', collapsed ? 'px-2' : 'px-3')}>
          {groups.map((group, i) => (
            <div key={group.label} className={cn(i > 0 && 'mt-5')}>
              {/* Nhóm 1 mục không cần nhãn: khoảng trống đã đủ tách nhóm. */}
              {!collapsed && group.items.length > 1 && (
                <p className="px-2.5 pb-1.5 text-caption font-medium text-ink-3">{t.nav.groups[group.key]}</p>
              )}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <li key={item.key}>
                    <SidebarNavItem item={item} to={item.to((p) => can(p))} collapsed={collapsed} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className={cn('flex items-center gap-1 border-t border-border p-2', collapsed && 'flex-col')}>
          <div className={cn('min-w-0', !collapsed && 'flex-1')}>
            <SidebarAccount collapsed={collapsed} />
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggle}
            aria-label={collapsed ? t.nav.expand : t.nav.collapse}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
      </div>
    </aside>
  );
}
