import React from 'react';
import type { User } from '../../services/user.types';
import { mockRolePermissions } from '../../mocks/user.fixture';
import { Modal, Button, Badge } from '@/components';
import styles from './UserDetailModal.module.css';

interface UserDetailModalProps {
  isOpen: boolean;
  user?: User;
  onClose: () => void;
  onEdit: (user: User) => void;
  onToggleLock: (user: User) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
  isOpen,
  user,
  onClose,
  onEdit,
  onToggleLock,
}) => {
  if (!isOpen || !user) return null;

  const roleMeta = mockRolePermissions[user.role];

  return (
    <Modal
      onClose={onClose}
      title="👤 Chi tiết hồ sơ người dùng"
      size="lg"
    >
      <div className={styles.detailContainer}>
        {/* Header card */}
        <div className={styles.headerCard}>
          <div
            className={styles.avatarLarge}
            style={{ backgroundColor: user.avatarColor || '#3182ce' }}
          >
            {getInitials(user.name)}
          </div>
          <div className={styles.headerInfo}>
            <div className={styles.nameRow}>
              <span className={styles.userName}>{user.name}</span>
              <span className={styles.userCode}>({user.employeeCode})</span>
            </div>
            <div className={styles.badgeRow}>
              <Badge variant={roleMeta?.badgeVariant || 'default'}>
                {roleMeta?.roleName || user.role}
              </Badge>
              {user.status === 'active' ? (
                <Badge variant="success">🟢 Đang hoạt động</Badge>
              ) : (
                <Badge variant="danger">🔒 Tài khoản đã khóa</Badge>
              )}
            </div>
          </div>
        </div>

        {/* Cảnh báo khóa tài khoản nếu có */}
        {user.status === 'locked' && (
          <div className={styles.lockedWarning}>
            <div className={styles.lockedTitle}>⚠️ Tài khoản này đang bị tạm khóa</div>
            <div><strong>Lý do:</strong> {user.lockedReason || 'Chưa ghi nhận lý do'}</div>
            {user.lockedAt && <div><strong>Thời điểm khóa:</strong> {user.lockedAt}</div>}
          </div>
        )}

        {/* Thông tin nhân viên chi tiết */}
        <div className={styles.gridInfo}>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Email công ty</span>
            <span className={styles.infoValue}>{user.email}</span>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Số điện thoại</span>
            <span className={styles.infoValue}>{user.phone}</span>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Phòng ban</span>
            <span className={styles.infoValue}>{user.department}</span>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Chức danh công việc</span>
            <span className={styles.infoValue}>{user.position}</span>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Đăng nhập gần nhất</span>
            <span className={styles.infoValue}>{user.lastLoginAt || 'Chưa đăng nhập'}</span>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Ngày tạo tài khoản</span>
            <span className={styles.infoValue}>{user.createdAt}</span>
          </div>
        </div>

        {/* Quyền hạn vai trò */}
        {roleMeta && (
          <div className={styles.permissionsSection}>
            <div className={styles.sectionTitle}>
              <span>🛡️ Phạm vi quyền hạn: {roleMeta.roleName}</span>
            </div>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>
              {roleMeta.description}
            </p>
            <ul className={styles.permissionsList}>
              {roleMeta.permissions.map((perm, i) => (
                <li key={i} className={styles.permissionItem}>
                  ✓ {perm}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              onClose();
              onEdit(user);
            }}
          >
            ✏️ Chỉnh sửa thông tin
          </Button>
          {user.status === 'active' ? (
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                onToggleLock(user);
              }}
            >
              🔒 Khóa tài khoản
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                onToggleLock(user);
              }}
            >
              🔓 Mở khóa tài khoản
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
