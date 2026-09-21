import { useState, type FormEvent, useEffect } from 'react';
import { Button, Field, Spinner } from '@/components';
import type { UserSession } from '@/types/common';
import { useAuthSession } from '../../hooks/useAuthSession';
import styles from './LoginForm.module.css';

export interface LoginFormProps {
  onSuccess?: (user?: UserSession) => void;
  prefillEmail?: string;
  prefillPassword?: string;
}

export function LoginForm({ onSuccess, prefillEmail = '', prefillPassword = '' }: LoginFormProps) {
  const { login, isLoading, error, clearError } = useAuthSession();

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState(prefillPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (prefillEmail) setEmail(prefillEmail);
    if (prefillPassword) setPassword(prefillPassword);
  }, [prefillEmail, prefillPassword]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();

    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = 'Vui lòng nhập địa chỉ email';
    } else if (!email.includes('@')) {
      errors.email = 'Email không đúng định dạng';
    }

    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 4) {
      errors.password = 'Mật khẩu phải từ 4 ký tự trở lên';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      const loggedUser = await login({
        email: email.trim(),
        password,
        rememberMe,
      });
      onSuccess?.(loggedUser);
    } catch {
      // Error is caught in useAuthSession and set into `error`
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div>
        <h2 className={styles.title}>Đăng nhập</h2>
        <p className={styles.subtitle}>Truy cập hệ thống quản lý và số hoá báo giá tour du lịch</p>
      </div>

      {error && (
        <div className={styles.errorAlert} role="alert">
          <span className={styles.errorIcon}>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <Field
        label="Email hoặc tên đăng nhập"
        placeholder="vd: staff.luutru@travelerp.vn"
        value={email}
        onChange={(val) => {
          setEmail(val);
          if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
        }}
        error={fieldErrors.email}
        required
        type="email"
        autoComplete="email"
      />

      <Field
        label="Mật khẩu"
        error={fieldErrors.password}
        required
      >
        <div className={styles.passwordWrapper}>
          <input
            className={`field-input ${fieldErrors.password ? 'has-error' : ''} ${styles.passwordInput}`}
            style={{
              width: '100%',
              padding: '8px 42px 8px 12px',
              borderRadius: 'var(--radius-xs)',
              border: `1px solid ${fieldErrors.password ? 'var(--color-danger)' : 'var(--color-line-strong)'}`,
              fontSize: 'var(--text-sm)',
              outline: 'none',
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-ink)',
            }}
            type={showPassword ? 'text' : 'password'}
            placeholder="Mật khẩu (mặc định: 123456)"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            autoComplete="current-password"
          />
          <button
            type="button"
            className={styles.togglePasswordBtn}
            onClick={() => setShowPassword((prev) => !prev)}
            title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            tabIndex={-1}
          >
            {showPassword ? '🙈' : '👁️'}
          </button>
        </div>
      </Field>

      <div className={styles.optionsRow}>
        <label className={styles.rememberLabel}>
          <input
            type="checkbox"
            className={styles.rememberCheckbox}
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <span>Ghi nhớ đăng nhập</span>
        </label>

        <button
          type="button"
          className={styles.forgotLink}
          onClick={() => alert('Vui lòng liên hệ Quản trị viên (admin@travelerp.vn) để cấp lại mật khẩu.')}
        >
          Quên mật khẩu?
        </button>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className={styles.submitBtn}
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Spinner size="sm" />
            <span>Đang xác thực...</span>
          </>
        ) : (
          'Đăng nhập hệ thống'
        )}
      </Button>

      <div className={styles.demoHint}>
        💡 <strong>Mẹo kiểm thử:</strong> Chọn nhanh 1 trong 5 tài khoản mẫu ở bên dưới để đăng nhập tức thì không cần gõ.
      </div>
    </form>
  );
}
