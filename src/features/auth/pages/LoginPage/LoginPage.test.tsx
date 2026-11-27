// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { clearSession, getSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { LanguageProvider } from '@/app/providers/LanguageProvider';
import { AuthProvider } from '@/features/auth/components/AuthProvider';
import { LoginPage } from './LoginPage';

function renderLogin() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  );
}

describe('LoginPage', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    mockStore.reset();
    clearSession();
    try {
      window.localStorage.clear();
    } catch {
      /* ignore */
    }
    vi.restoreAllMocks();
  });

  it('renders the login form with login and password fields', () => {
    renderLogin();
    expect(screen.getByLabelText('Mã nhân viên hoặc email')).toBeInTheDocument();
    expect(screen.getByLabelText('Mật khẩu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
  });

  it('does not submit when login or password is blank', async () => {
    const user = userEvent.setup();
    renderLogin();
    const submitBtn = screen.getByRole('button', { name: 'Đăng nhập' });
    // Required native inputs block submission; nothing should throw and no session should be set.
    await user.click(submitBtn);
    expect(getSessionUserId()).toBeNull();
  });

  it('logs in successfully with a valid employee id and sets the session', async () => {
    const errorSpy = vi.spyOn(toast, 'error').mockImplementation(() => '');
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Mã nhân viên hoặc email'), 'u-quan');
    await user.type(screen.getByLabelText('Mật khẩu'), 'Dev@123456');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => expect(getSessionUserId()).toBe('u-quan'));
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('shows an error toast and clears the password on invalid credentials', async () => {
    const errorSpy = vi.spyOn(toast, 'error').mockImplementation(() => '');
    const user = userEvent.setup();
    renderLogin();

    const passwordInput = screen.getByLabelText('Mật khẩu');
    await user.type(screen.getByLabelText('Mã nhân viên hoặc email'), 'does-not-exist');
    await user.type(passwordInput, 'whatever');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith('Sai mã nhân viên/email hoặc mật khẩu'),
    );
    expect(getSessionUserId()).toBeNull();
    await waitFor(() => expect(passwordInput).toHaveValue(''));
  });

  it('rejects login for a locked account via the demo accounts list', async () => {
    const errorSpy = vi.spyOn(toast, 'error').mockImplementation(() => '');
    const user = userEvent.setup();
    renderLogin();

    // Open the quick-demo section and the "other accounts" list, which includes locked u-bao.
    await user.click(screen.getByRole('button', { name: /Tài khoản demo nhanh/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Tài khoản khác/ })).toBeInTheDocument(),
    );
    await user.click(screen.getByRole('button', { name: /Tài khoản khác/ }));

    const lockedButton = await screen.findByRole('button', { name: /Phan Quốc Bảo/ });
    expect(lockedButton).toBeDisabled();
  });

  it('logs in as a quick-demo primary account by clicking its card', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /Tài khoản demo nhanh/ }));
    const card = await screen.findByRole('button', { name: /Đỗ Minh Quân/ });
    await user.click(card);

    await waitFor(() => expect(getSessionUserId()).toBe('u-quan'));
  });

  it('opens the forgot-password dialog, sends successfully, and shows a toast', async () => {
    const successSpy = vi.spyOn(toast, 'success').mockImplementation(() => '');
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Email'), 'quan.do@bbktravel.vn');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi mật khẩu mới' }));

    await waitFor(() => expect(successSpy).toHaveBeenCalledWith('Link đặt lại mật khẩu đã được gửi đến email của bạn'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows an inline error in the forgot-password dialog for an unknown email', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Quên mật khẩu?' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Email'), 'nobody@nowhere.com');
    await user.click(within(dialog).getByRole('button', { name: 'Gửi mật khẩu mới' }));

    expect(await within(dialog).findByText('Email không tồn tại trong hệ thống')).toBeInTheDocument();
  });
});
