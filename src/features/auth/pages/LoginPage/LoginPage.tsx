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
import { errorMessage } from '@/lib/query';
import { SinglePageLayout } from '@/app/layout/SinglePageLayout';
import { useAuth } from '../../hooks/use-auth';
import { useLanguage } from '@/lib/i18n';

export function LoginPage() {
  const { login, forgotPassword } = useAuth();
  const { t } = useLanguage();
  const [pending, setPending] = useState(false);
  const [loginValue, setLoginValue] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotPending, setForgotPending] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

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

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || forgotPending) return;
    setForgotPending(true);
    setForgotError(null);
    try {
      await forgotPassword(forgotEmail.trim());
      setForgotOpen(false);
      setForgotEmail('');
      toast.success(t.login.forgotSent);
    } catch (error) {
      setForgotError(errorMessage(error));
    } finally {
      setForgotPending(false);
    }
  };

  return (
    <SinglePageLayout largeBrand>
      <h1 className="mb-6 font-serif text-display">{t.login.title}</h1>

      <form onSubmit={handleSubmit} className="mb-8 max-w-sm space-y-4">
        <div>
          <Label htmlFor="login-input">{t.login.loginLabel}</Label>
          <Input
            id="login-input"
            name="login"
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            placeholder={t.login.loginPlaceholder}
            autoComplete="username"
            required
            disabled={pending}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="password-input">{t.login.password}</Label>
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
              {t.login.forgot}
            </Button>
          </div>
        </div>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? t.login.submitting : t.login.submit}
        </Button>
      </form>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.login.forgotTitle}</DialogTitle>
            <DialogDescription>{t.login.forgotIntro}</DialogDescription>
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
                {t.login.close}
              </Button>
              <Button type="submit" disabled={forgotPending}>
                {forgotPending ? t.login.sending : t.login.send}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </SinglePageLayout>
  );
}
