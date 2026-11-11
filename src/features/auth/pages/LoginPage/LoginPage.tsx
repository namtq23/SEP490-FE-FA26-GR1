import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/query';
import { ROLE_ORDER } from '@/lib/labels';
import { SinglePageLayout } from '@/app/layout/SinglePageLayout';
import type { User } from '@/features/admin/services/user.types';
import { DemoAccountCard } from '../../components/DemoAccountCard';
import { OtherAccountsList } from '../../components/OtherAccountsList';
import { useAuth } from '../../hooks/use-auth';
import { useDemoAccounts } from '../../hooks/use-demo-accounts';

/** Hiện thêm ở "Tài khoản demo nhanh" ngoài isDemoPrimary: NV Nhà hàng–Cảnh điểm, QL + NV Xe–Visa. */
const EXTRA_QUICK_DEMO_IDS = ['u-mai', 'u-hung', 'u-duc'];

export function LoginPage() {
  const { login, loginAs, forgotPassword } = useAuth();
  const accounts = useDemoAccounts();
  const [showOthers, setShowOthers] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const [pending, setPending] = useState(false);
  const [loginValue, setLoginValue] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotPending, setForgotPending] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const isQuickDemo = (u: { id: string; isDemoPrimary?: boolean }) =>
    u.isDemoPrimary || EXTRA_QUICK_DEMO_IDS.includes(u.id);
  const primary = (accounts.data ?? [])
    .filter(isQuickDemo)
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
  const others = (accounts.data ?? []).filter((u) => !isQuickDemo(u));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginValue.trim() || !passwordValue) return;
    setPending(true);
    try {
      await login({ login: loginValue.trim(), password: passwordValue });
    } catch (error) {
      setPasswordValue('');
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const enter = async (user: User) => {
    setPending(true);
    try {
      await loginAs(user.id);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || forgotPending) return;
    setForgotPending(true);
    setForgotError(null);
    try {
      await forgotPassword(forgotEmail.trim());
      setForgotOpen(false);
      setForgotEmail('');
      toast.success('Link đặt lại mật khẩu đã được gửi đến email của bạn');
    } catch (error) {
      setForgotError(errorMessage(error));
    } finally {
      setForgotPending(false);
    }
  };

  return (
    <SinglePageLayout>
      <h1 className="font-serif text-display">Đăng nhập</h1>
      <p className="mt-1 mb-6 text-body text-ink-2">
        Nhập mã nhân viên hoặc email để đăng nhập vào hệ thống.
      </p>

      <form onSubmit={handleSubmit} className="mb-8 max-w-sm space-y-4">
        <div>
          <Label htmlFor="login-input">Mã nhân viên hoặc email</Label>
          <Input
            id="login-input"
            name="login"
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            placeholder="QT-ADMIN hoặc admin@bbk.local"
            autoComplete="username"
            required
            disabled={pending}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="password-input">Mật khẩu</Label>
          <Input
            id="password-input"
            name="password"
            type="password"
            value={passwordValue}
            onChange={(e) => setPasswordValue(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
            disabled={pending}
            className="mt-1.5"
          />
          <div className="mt-1.5 text-right">
            <Button
              type="button"
              variant="link"
              size="sm"
              className="text-caption"
              onClick={() => {
                setForgotError(null);
                setForgotOpen(true);
              }}
            >
              Quên mật khẩu?
            </Button>
          </div>
        </div>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Quên mật khẩu</DialogTitle>
            <DialogDescription>
              Nhập email đã đăng ký, chúng tôi sẽ gửi mật khẩu mới đến email của bạn.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <Label htmlFor="forgot-email">Email</Label>
              <Input
                id="forgot-email"
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="admin@bbk.local"
                autoComplete="email"
                required
                disabled={forgotPending}
                className="mt-1.5"
              />
            </div>
            {forgotError && <Banner variant="danger" title={forgotError} />}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setForgotOpen(false)}
                disabled={forgotPending}
              >
                Đóng
              </Button>
              <Button type="submit" disabled={forgotPending}>
                {forgotPending ? 'Đang gửi...' : 'Gửi mật khẩu mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="border-t border-rule pt-6">
        <Button
          variant="ghost"
          size="sm"
          className="text-ink-2 hover:text-ink"
          onClick={() => setShowDemo((v) => !v)}
          aria-expanded={showDemo}
        >
          Tài khoản demo nhanh {showDemo ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
        </Button>

        {showDemo && (
          <div className="mt-4">
            <p className="mb-3 text-caption text-ink-3">
              Chọn tài khoản demo theo vai trò (mật khẩu: Dev@123456).
            </p>
            {accounts.isError && (
              <Banner variant="danger" title="Chưa tải được danh sách tài khoản — Thử lại" className="mb-4" />
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {accounts.isLoading
                ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)
                : primary.map((u) => (
                    <DemoAccountCard
                      key={u.id}
                      user={u}
                      destination={u.role === 'admin' ? 'Người dùng' : 'Việc của tôi'}
                      onSelect={enter}
                      pending={pending}
                    />
                  ))}
            </div>
            <div className="mt-4">
              <Button variant="link" onClick={() => setShowOthers((v) => !v)} aria-expanded={showOthers}>
                Tài khoản khác {showOthers ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
              </Button>
              {showOthers && (
                <div className="mt-3">
                  <OtherAccountsList users={others} onSelect={enter} pending={pending} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </SinglePageLayout>
  );
}
