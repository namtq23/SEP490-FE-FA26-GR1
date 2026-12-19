import { ChevronsUpDown, LogOut, Settings } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage, type Messages } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { initials } from '@/features/auth/utils/initials';
import { canSendQuotationDirect } from '@/lib/permissions';

const roleLine = (
  t: Messages,
  u: { role: keyof Messages['roles']; department: keyof Messages['departments'] | null },
) => `${t.roles[u.role]}${u.department ? ` · ${t.departments[u.department]}` : ''}`;

/** Khối tài khoản ở chân sidebar: bấm mở menu Cài đặt · Đăng xuất. */
export function SidebarAccount({ collapsed }: { collapsed: boolean }) {
  const { user, logout } = useAuth();
  const { can, codes } = usePermissions();
  const navigate = useNavigate();
  const { t } = useLanguage();
  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t.account.open(user.name)}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-sheet-2 data-[state=open]:bg-sheet-2',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
            collapsed && 'w-auto justify-center',
          )}
        >
          <Avatar className="size-8 shrink-0">
            <AvatarFallback className="bg-primary text-caption font-semibold text-on-primary">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-table font-semibold text-ink">{user.name}</span>
                <span className="block truncate text-caption text-ink-3">{roleLine(t, user)}</span>
              </span>
              <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-ink-3" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={collapsed ? 'right' : 'top'} align="start" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-body font-semibold">{user.name}</span>
          <span className="block text-caption text-ink-3">{roleLine(t, user)}</span>
          {/* Sale biết mình gửi thẳng được hay phải qua Quản lý duyệt (Quản trị chỉnh ở Vai trò & quyền). */}
          {can('quotes.edit') && (
            <span className="mt-1 block text-caption text-ink-2">
              {canSendQuotationDirect(user, codes) ? t.account.sendDirect : t.account.sendNeedsApproval}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => navigate(can('catalog.view') ? '/settings/seasons' : '/settings/backdrop')}
        >
          <Settings aria-hidden /> {t.account.settings}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()}>
          <LogOut aria-hidden /> {t.account.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
