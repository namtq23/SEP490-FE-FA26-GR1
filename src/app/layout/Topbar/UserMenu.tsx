import { Keyboard, LogOut, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { USE_MOCK } from '@/lib/config';
import { useLanguage } from '@/lib/i18n';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { initials } from '@/features/auth/utils/initials';
import { authService } from '@/features/auth/services/auth.service';

/** Menu người dùng: "Khôi phục dữ liệu mẫu" (hộp xác nhận) · "Đăng xuất". Không có bộ chuyển vai trò. */
export function UserMenu({ onShowShortcuts }: { onShowShortcuts: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const { t } = useLanguage();
  if (!user) return null;

  const reset = () => {
    void authService.resetDemoData().then(() => {
      toast.success(t.account.resetDone);
      navigate('/');
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-sheet-2 focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={`Tài khoản ${user.name}`}
          >
            <Avatar className="size-7">
              <AvatarFallback className="bg-primary-wash text-caption font-semibold text-primary-ink">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left leading-tight lg:block">
              <span className="block text-table font-semibold text-ink">{user.shortName}</span>
              <span className="block text-caption text-ink-3">{t.roles[user.role]}</span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <span className="block text-body font-semibold">{user.name}</span>
            <span className="block text-caption text-ink-3">
              {t.roles[user.role]}
              {user.department ? ` · ${t.departments[user.department]}` : ''}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onShowShortcuts}>
            <Keyboard aria-hidden /> {t.account.shortcuts}
          </DropdownMenuItem>
          {USE_MOCK && (
            <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
              <RotateCcw aria-hidden /> {t.account.resetDemo}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {/* RequireAuth tự đưa về /login khi phiên trống — không mang theo trang đang mở. */}
          <DropdownMenuItem onSelect={() => void logout()}>
            <LogOut aria-hidden /> {t.account.logout}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Khôi phục dữ liệu mẫu?</AlertDialogTitle>
            <AlertDialogDescription>Mọi thay đổi trong phiên demo sẽ mất.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={reset}>Khôi phục</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
