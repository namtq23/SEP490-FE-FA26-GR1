import { Check, X } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SinglePageLayout } from '@/app/layout/SinglePageLayout';
import { cn } from '@/lib/utils';
import { errorMessage } from '@/lib/query';
import { useAuth } from '../../hooks/use-auth';

function Requirement({ ok, children }: { ok: boolean; children: ReactNode }) {
  const Icon = ok ? Check : X;
  return (
    <li
      className={cn(
        'flex items-center gap-1.5 text-caption',
        ok ? 'text-success' : 'text-danger',
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
      {children}
    </li>
  );
}

export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const minLength = password.length >= 8;
  const maxLength = password.length <= 72;
  const matches = confirm.length > 0 && password === confirm;
  const valid = minLength && maxLength && matches;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !valid) return;
    setPending(true);
    setError(null);
    try {
      await resetPassword(token, password);
      toast.success('Đặt lại mật khẩu thành công');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  if (!token) {
    return (
      <SinglePageLayout>
        <h1 className="font-serif text-display">Đặt lại mật khẩu</h1>
        <div className="mt-6 max-w-sm space-y-4">
          <Banner variant="danger" title="Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn" />
          <Button variant="link" className="px-0" onClick={() => navigate('/login', { replace: true })}>
            Quay lại đăng nhập
          </Button>
        </div>
      </SinglePageLayout>
    );
  }

  return (
    <SinglePageLayout>
      <h1 className="font-serif text-display">Đặt lại mật khẩu</h1>
      <p className="mt-1 mb-6 text-body text-ink-2">Tạo mật khẩu mới cho tài khoản của bạn.</p>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
        <div>
          <Label htmlFor="reset-password">Mật khẩu mới</Label>
          <Input
            id="reset-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            required
            disabled={pending}
            className="mt-1.5"
          />
          <ul className="mt-2 space-y-1" aria-live="polite">
            <Requirement ok={minLength}>Tối thiểu 8 ký tự</Requirement>
            <Requirement ok={maxLength}>Tối đa 72 ký tự</Requirement>
          </ul>
        </div>
        <div>
          <Label htmlFor="reset-confirm">Xác nhận mật khẩu</Label>
          <Input
            id="reset-confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            required
            disabled={pending}
            className="mt-1.5"
          />
          {confirm.length > 0 && (
            <ul className="mt-2 space-y-1" aria-live="polite">
              <Requirement ok={matches}>Mật khẩu xác nhận khớp</Requirement>
            </ul>
          )}
        </div>
        {error && <Banner variant="danger" title={error} />}
        <Button type="submit" disabled={pending || !valid} className="w-full">
          {pending ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}
        </Button>
      </form>
    </SinglePageLayout>
  );
}
