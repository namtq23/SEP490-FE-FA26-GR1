import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components';
import { useAuthSession } from '../../hooks/useAuthSession';
import styles from './UserMenu.module.css';

const ROLE_DISPLAY_MAP: Record<string, { title: string; badgeVariant: 'info' | 'primary' | 'warning' | 'default' | 'success'; avatarClass: string; text: string }> = {
  staff: { title: 'Staff Lưu trú', badgeVariant: 'info', avatarClass: styles.avatarStaff, text: 'NA' },
  manager: { title: 'Manager Lưu trú', badgeVariant: 'primary', avatarClass: styles.avatarManager, text: 'TB' },
  department_head: { title: 'Trưởng bộ phận', badgeVariant: 'warning', avatarClass: styles.avatarHead, text: 'HL' },
  seller: { title: 'Seller Thị trường', badgeVariant: 'success', avatarClass: styles.avatarSeller, text: 'MT' },
  admin: { title: 'Quản trị viên', badgeVariant: 'default', avatarClass: styles.avatarAdmin, text: 'AD' },
};

export function UserMenu() {
  const { user, logout } = useAuthSession();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const roleMeta = ROLE_DISPLAY_MAP[user.role] ?? ROLE_DISPLAY_MAP.staff;

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className={styles.wrapper} ref={dropdownRef}>
      <button
        type="button"
        className={styles.triggerBtn}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        title={`Tài khoản: ${user.name} (${roleMeta.title})`}
      >
        <div className={`${styles.avatar} ${roleMeta.avatarClass}`}>
          {roleMeta.text}
        </div>
        <div className={styles.userSummary}>
          <span className={styles.userName}>{user.name}</span>
          <Badge variant={roleMeta.badgeVariant}>{roleMeta.title}</Badge>
        </div>
        <span className={styles.chevron}>{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className={styles.dropdown} role="menu">
          <div className={styles.dropdownHeader}>
            <div className={styles.profileName}>{user.name}</div>
            <div className={styles.profileEmail}>{user.email}</div>
            <div className={styles.profileMeta}>
              <span>Phòng ban: <strong>{user.department ?? 'N/A'}</strong></span>
              <span>Mã nhân viên: <code>{user.id}</code></span>
            </div>
          </div>

          <div className={styles.dropdownBody}>
            <button
              type="button"
              className={styles.dropdownItem}
              onClick={() => {
                setIsOpen(false);
                navigate('/');
              }}
            >
              <span>🏠</span>
              <span>Trang tổng quan cá nhân</span>
            </button>

            <button
              type="button"
              className={styles.dropdownItem}
              onClick={() => {
                alert(`Thông tin tài khoản:\nTên: ${user.name}\nEmail: ${user.email}\nVai trò: ${roleMeta.title}\nPhòng ban: ${user.department}`);
                setIsOpen(false);
              }}
            >
              <span>👤</span>
              <span>Hồ sơ người dùng</span>
            </button>

            <div className={styles.divider} />

            <button
              type="button"
              className={styles.logoutBtn}
              onClick={handleLogout}
              role="menuitem"
            >
              <span>🚪</span>
              <span>Đăng xuất khỏi hệ thống</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
