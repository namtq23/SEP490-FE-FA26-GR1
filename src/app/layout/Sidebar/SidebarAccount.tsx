import { Check, ChevronsUpDown, LogOut, Settings, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DEPARTMENT_LABELS, ROLE_LABELS, ROLE_ORDER } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useDemoAccounts } from '@/features/auth/hooks/use-demo-accounts';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { initials } from '@/features/auth/utils/initials';
import { isQuickDemo } from '@/features/auth/utils/quick-demo';

const roleLine = (u: { role: keyof typeof ROLE_LABELS; department: keyof typeof DEPARTMENT_LABELS | null }) =>
  `${ROLE_LABELS[u.role]}${u.department ? ` · ${DEPARTMENT_LABELS[u.department]}` : ''}`;

/** Khối tài khoản ở chân sidebar: bấm mở menu Cài đặt · Đổi tài khoản demo · Đăng xuất. */
export function SidebarAccount({ collapsed }: { collapsed: boolean }) {
  const { user, loginAs, logout } = useAuth();
  const { can } = usePermissions();
  const navigate = useNavigate();
  const accounts = useDemoAccounts();
  if (!user) return null;

  const demo = (accounts.data ?? [])
    .filter(isQuickDemo)
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));

  const switchTo = async (id: string, name: string) => {
    if (id === user.id) return;
    try {
      await loginAs(id);
      navigate('/');
      toast.success(`Đã chuyển sang ${name}`);
    } catch {
      toast.error('Không đổi được tài khoản demo. Thử đăng nhập lại từ trang đăng nhập.');
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Tài khoản ${user.name}: mở menu`}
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
                <span className="block truncate text-caption text-ink-3">{roleLine(user)}</span>
              </span>
              <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-ink-3" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={collapsed ? 'right' : 'top'} align="start" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-body font-semibold">{user.name}</span>
          <span className="block text-caption text-ink-3">{roleLine(user)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {can('catalog.view') && (
          <DropdownMenuItem onSelect={() => navigate('/settings/seasons')}>
            <Settings aria-hidden /> Cài đặt
          </DropdownMenuItem>
        )}
        {demo.length > 0 && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <UsersRound aria-hidden className="size-4 text-ink-3" /> Đổi tài khoản demo
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-72">
              {demo.map((u) => (
                <DropdownMenuItem key={u.id} onSelect={() => void switchTo(u.id, u.name)}>
                  <Avatar className="size-6 shrink-0">
                    <AvatarFallback className="bg-primary-wash text-[10px] font-semibold text-primary-ink">
                      {initials(u.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate">{u.name}</span>
                    <span className="block truncate text-caption text-ink-3">{roleLine(u)}</span>
                  </span>
                  {u.id === user.id && <Check aria-label="Đang dùng" className="text-primary" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()}>
          <LogOut aria-hidden /> Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
