import { Badge, Button } from '@/components';
import type { UserSession } from '@/types/common';
import { DEMO_ACCOUNTS } from '../../mocks/auth.fixture';
import type { DemoAccount } from '../../services/auth.types';
import { useAuthSession } from '../../hooks/useAuthSession';
import styles from './DemoAccountPicker.module.css';

export interface DemoAccountPickerProps {
  onPrefill: (email: string, password: string) => void;
  onLoginSuccess?: (user?: UserSession) => void;
}

const AVATAR_CLASS_MAP: Record<string, string> = {
  staff: styles.avatarStaff,
  manager: styles.avatarManager,
  department_head: styles.avatarHead,
  seller: styles.avatarSeller,
  admin: styles.avatarAdmin,
};

export function DemoAccountPicker({ onPrefill, onLoginSuccess }: DemoAccountPickerProps) {
  const { login, isLoading } = useAuthSession();

  const handleInstantLogin = async (account: DemoAccount) => {
    try {
      const loggedUser = await login({
        email: account.email,
        password: account.password,
        rememberMe: true,
      });
      onLoginSuccess?.(loggedUser);
    } catch {
      // Handled in auth session
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>
          <span>👥</span>
          <span>Tài khoản kiểm thử nhanh (Demo Roles)</span>
        </span>
        <Badge variant="info" className={styles.badge}>
          Mật khẩu: 123456
        </Badge>
      </div>

      <div className={styles.grid}>
        {DEMO_ACCOUNTS.map((account) => {
          const avatarClass = AVATAR_CLASS_MAP[account.role] ?? styles.avatarStaff;

          return (
            <div key={account.role} className={styles.accountCard}>
              <div className={styles.accountLeft}>
                <div className={`${styles.avatar} ${avatarClass}`}>
                  {account.avatarText}
                </div>
                <div className={styles.accountDetails}>
                  <div className={styles.accountTopRow}>
                    <span className={styles.accountName}>{account.name}</span>
                    <Badge variant={account.badgeVariant}>
                      {account.roleTitle}
                    </Badge>
                  </div>
                  <span className={styles.accountEmail}>{account.email}</span>
                  <span className={styles.accountDesc} title={account.description}>
                    {account.description}
                  </span>
                </div>
              </div>

              <div className={styles.actions}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onPrefill(account.email, account.password)}
                  title="Điền email và mật khẩu vào form đăng nhập"
                  disabled={isLoading}
                >
                  Điền form
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className={styles.quickLoginBtn}
                  onClick={() => handleInstantLogin(account)}
                  title={`Đăng nhập trực tiếp với vai trò ${account.roleTitle}`}
                  disabled={isLoading}
                >
                  ⚡ Đăng nhập
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
