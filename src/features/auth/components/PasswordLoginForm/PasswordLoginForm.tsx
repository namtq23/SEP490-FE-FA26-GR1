import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Banner } from '@/components/common/Banner';
import { FormField } from '@/components/common/Form/FormField';
import { fieldA11y } from '@/components/common/Form/field-a11y';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/query';
import type { LoginCredentials } from '../../services/auth.service';

const schema = z.object({
  login: z.string().trim().min(1, 'Nhập mã nhân viên hoặc email'),
  password: z.string().min(1, 'Nhập mật khẩu'),
});

interface PasswordLoginFormProps {
  onSubmit: (values: LoginCredentials) => Promise<unknown>;
}

/** Đăng nhập API thật (`POST /auth/login`): mã nhân viên/email + mật khẩu. */
export function PasswordLoginForm({ onSubmit }: PasswordLoginFormProps) {
  const form = useForm<LoginCredentials>({
    resolver: zodResolver(schema),
    defaultValues: { login: '', password: '' },
    mode: 'onTouched',
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      form.setError('root', { message: errorMessage(error) });
    }
  });

  return (
    <form onSubmit={submit} noValidate className="grid max-w-sm gap-4">
      {errors.root?.message && <Banner variant="danger" title={errors.root.message} />}
      <FormField id="login" label="Mã nhân viên hoặc email" required error={errors.login?.message}>
        <Input
          {...fieldA11y('login', errors.login?.message)}
          autoComplete="username"
          autoFocus
          {...form.register('login')}
        />
      </FormField>
      <FormField id="password" label="Mật khẩu" required error={errors.password?.message}>
        <Input
          {...fieldA11y('password', errors.password?.message)}
          type="password"
          autoComplete="current-password"
          {...form.register('password')}
        />
      </FormField>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </Button>
    </form>
  );
}
