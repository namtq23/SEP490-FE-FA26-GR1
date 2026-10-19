import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/query';
import { ROLE_ORDER } from '@/lib/labels';
import { SinglePageLayout } from '@/app/layout/SinglePageLayout';
import type { User } from '@/features/admin/services/user.types';
import { DemoAccountCard } from '../../components/DemoAccountCard';
import { OtherAccountsList } from '../../components/OtherAccountsList';
import { PasswordLoginForm } from '../../components/PasswordLoginForm';
import { useAuth } from '../../hooks/use-auth';
import { useDemoAccounts } from '../../hooks/use-demo-accounts';
import { AUTH_MODE } from '../../services/auth.service';

/** Đăng nhập: API thật → mã nhân viên/email + mật khẩu; mock → thẻ demo theo vai trò. */
export function LoginPage() {
  return AUTH_MODE === 'password' ? <PasswordLoginPage /> : <DemoLoginPage />;
}

function PasswordLoginPage() {
  const { login } = useAuth();
  return (
    <SinglePageLayout>
      <h1 className="font-serif text-display">Đăng nhập</h1>
      <p className="mt-1 mb-6 text-body text-ink-2">Dùng mã nhân viên hoặc email công ty.</p>
      {/* PublicOnly chuyển về trang đang mở dở hoặc trang đích của vai trò. */}
      <PasswordLoginForm onSubmit={login} />
    </SinglePageLayout>
  );
}

/** Đăng nhập demo: 5 thẻ theo vai trò + "Tài khoản khác". Không có ô mật khẩu. */
function DemoLoginPage() {
  const { loginAs } = useAuth();
  const accounts = useDemoAccounts();
  const [showOthers, setShowOthers] = useState(false);
  const [pending, setPending] = useState(false);

  const primary = (accounts.data ?? [])
    .filter((u) => u.isDemoPrimary)
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
  const others = (accounts.data ?? []).filter((u) => !u.isDemoPrimary);

  const enter = async (user: User) => {
    setPending(true);
    try {
      // PublicOnly chuyển về trang đang mở dở hoặc trang đích của vai trò.
      await loginAs(user.id);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <SinglePageLayout>
      <h1 className="font-serif text-display">Đăng nhập</h1>
      <p className="mt-1 mb-6 text-body text-ink-2">Chọn tài khoản demo theo vai trò — không cần mật khẩu.</p>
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
      <div className="mt-6">
        <Button variant="link" onClick={() => setShowOthers((v) => !v)} aria-expanded={showOthers}>
          Tài khoản khác {showOthers ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
        </Button>
        {showOthers && (
          <div className="mt-3">
            <OtherAccountsList users={others} onSelect={enter} pending={pending} />
          </div>
        )}
      </div>
    </SinglePageLayout>
  );
}
