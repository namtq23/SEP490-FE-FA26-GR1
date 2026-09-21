import { type ReactNode } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth, MOCK_USERS } from '@/app/authContext';
import { Button, Badge } from '@/components';
import type { Role } from '@/types/common';
import styles from './RoleProtectedRoute.module.css';

const ROLE_LABELS: Record<Role, string> = {
  staff: 'Staff Lưu trú',
  manager: 'Manager Lưu trú',
  department_head: 'Trưởng bộ phận Lưu trú',
  seller: 'Seller Thị trường',
  admin: 'Quản trị viên',
};

export interface RoleProtectedRouteProps {
  allowedRoles: Role[];
  children?: ReactNode;
}

export function RoleProtectedRoute({ allowedRoles, children }: RoleProtectedRouteProps) {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const isAllowed = allowedRoles.includes(user.role);

  if (isAllowed) {
    return <>{children ?? <Outlet />}</>;
  }

  const primaryAllowedRole = allowedRoles[0];
  const requiredRoleNames = allowedRoles.map((r) => ROLE_LABELS[r]).join(', ');

  const handleSwitchAndStay = () => {
    if (primaryAllowedRole && MOCK_USERS[primaryAllowedRole]) {
      setUser(MOCK_USERS[primaryAllowedRole]);
    }
  };

  const handleGoHome = () => {
    if (user.role === 'staff') {
      navigate('/');
    } else if (user.role === 'manager') {
      navigate('/approval');
    } else if (user.role === 'seller') {
      navigate('/quotes');
    } else {
      navigate('/');
    }
  };

  return (
    <div className={styles.forbiddenContainer}>
      <div className={styles.forbiddenCard}>
        <div className={styles.iconWrapper}>🔒</div>
        <h2 className={styles.title}>403 — Không có quyền truy cập</h2>
        <p className={styles.description}>
          Màn hình này được giới hạn quyền hạn. Bạn không có quyền truy cập chức năng này với vai trò hiện tại.
        </p>

        <div className={styles.roleInfoBox}>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>Tài khoản hiện tại:</span>
            <span className={styles.infoValue}>
              {user.name} ({ROLE_LABELS[user.role] ?? user.role})
            </span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>Phòng ban:</span>
            <span className={styles.infoValue}>{user.department ?? 'N/A'}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>Quyền yêu cầu:</span>
            <span className={styles.infoValue}>
              <Badge variant="warning">{requiredRoleNames}</Badge>
            </span>
          </div>
        </div>

        <div className={styles.actions}>
          <Button variant="primary" onClick={handleSwitchAndStay}>
            🔄 Chuyển sang vai trò {ROLE_LABELS[primaryAllowedRole]} để xem
          </Button>
          <Button variant="secondary" onClick={handleGoHome}>
            Quay lại trang chính của tôi
          </Button>
        </div>
      </div>
    </div>
  );
}
