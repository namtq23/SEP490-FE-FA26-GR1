import { LanguageSwitch } from '@/components/common/LanguageSwitch';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { AppBreadcrumb } from './AppBreadcrumb';
import { CommandPalette } from './CommandPalette';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

/** Thanh trên (DESIGN › topbar): breadcrumb trái · ⌘K (đi tới trang) giữa · chuông, sáng/tối, người dùng bên phải. */
export function Topbar({
  onShowShortcuts,
  compactQuotation = false,
}: {
  onShowShortcuts: () => void;
  compactQuotation?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 grid h-topbar shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,360px)_minmax(0,1fr)] items-center gap-4 border-b border-rule bg-paper px-page-x">
      <div className="min-w-0">
        <AppBreadcrumb />
      </div>
      <div className="flex justify-center">
        <CommandPalette compact={compactQuotation} />
      </div>
      <div className="flex items-center justify-end gap-1">
        <LanguageSwitch />
        <NotificationBell />
        <ThemeToggle />
        <UserMenu onShowShortcuts={onShowShortcuts} />
      </div>
    </header>
  );
}
