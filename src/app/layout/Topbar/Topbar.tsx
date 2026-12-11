import { CircleHelp } from 'lucide-react';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLanguage } from '@/lib/i18n';
import { AppBreadcrumb } from './AppBreadcrumb';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

/**
 * Thanh trên, nằm trong tấm nội dung và dính đầu khi cuộn (nền kính mờ che nội dung trượt qua). Breadcrumb bên trái · chuông, sáng/tối, trợ giúp (?), người dùng
 * bên phải. Ô tìm (phím /) nằm ở đầu sidebar.
 */
export function Topbar({ onShowShortcuts }: { onShowShortcuts: () => void }) {
  const { t } = useLanguage();
  return (
    <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center justify-between gap-4 glass-bar pr-3 pl-page-x">
      <AppBreadcrumb />
      <div className="flex shrink-0 items-center gap-1">
        <NotificationBell />
        <ThemeToggle />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t.topbar.help}
              aria-keyshortcuts="?"
              onClick={onShowShortcuts}
            >
              <CircleHelp strokeWidth={1.5} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t.topbar.help}</TooltipContent>
        </Tooltip>
        <UserMenu onShowShortcuts={onShowShortcuts} />
      </div>
    </header>
  );
}
