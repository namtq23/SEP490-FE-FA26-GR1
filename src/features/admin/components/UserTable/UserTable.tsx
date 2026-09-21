import React from 'react';
import type { User } from '../../services/user.types';
import type { Role } from '@/types/common';
import { Badge } from '@/components';
import styles from './UserTable.module.css';

interface UserTableProps {
  users: User[];
  total: number;
  page: number;
  pageSize: number;
  loading?: boolean;
  onPageChange: (newPage: number) => void;
  onViewDetail: (user: User) => void;
  onEdit: (user: User) => void;
  onToggleLock: (user: User) => void;
}

const ROLE_CONFIG: Record<
  Role,
  { label: string; badgeVariant: 'info' | 'primary' | 'warning' | 'default' | 'success' }
> = {
  staff: { label: 'Staff Lưu trú', badgeVariant: 'info' },
  manager: { label: 'Manager Lưu trú', badgeVariant: 'primary' },
  department_head: { label: 'Trưởng bộ phận', badgeVariant: 'warning' },
  seller: { label: 'Seller Tour', badgeVariant: 'success' },
  admin: { label: 'Quản trị viên', badgeVariant: 'default' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const UserTable: React.FC<UserTableProps> = ({
  users,
  total,
  page,
  pageSize,
  loading,
  onPageChange,
  onViewDetail,
  onEdit,
  onToggleLock,
}) => {
  const totalPages = Math.ceil(total / pageSize) || 1;

  if (loading) {
    return (
      <div className={styles.tableContainer}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>⏳</div>
          <p>Đang tải danh sách người dùng...</p>
        </div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className={styles.tableContainer}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>👤</div>
          <p>Không tìm thấy tài khoản người dùng nào khớp với bộ lọc.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.tableContainer}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Liên hệ</th>
              <th>Phòng ban & Chức danh</th>
              <th>Vai trò hệ thống</th>
              <th>Trạng thái</th>
              <th>Đăng nhập gần nhất</th>
              <th style={{ textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const roleInfo = ROLE_CONFIG[u.role] || {
                label: u.role,
                badgeVariant: 'default',
              };

              return (
                <tr key={u.id}>
                  {/* Cột Nhân viên */}
                  <td>
                    <div className={styles.userCell}>
                      <div
                        className={styles.avatarCircle}
                        style={{ backgroundColor: u.avatarColor || '#3182ce' }}
                      >
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <div className={styles.userName}>{u.name}</div>
                        <div className={styles.userCode}>{u.employeeCode}</div>
                      </div>
                    </div>
                  </td>

                  {/* Cột Liên hệ */}
                  <td>
                    <div className={styles.contactInfo}>
                      <span className={styles.email}>{u.email}</span>
                      <span className={styles.phone}>{u.phone}</span>
                    </div>
                  </td>

                  {/* Cột Phòng ban */}
                  <td>
                    <div className={styles.deptInfo}>
                      <span className={styles.deptName}>{u.department}</span>
                      <span className={styles.positionName}>{u.position}</span>
                    </div>
                  </td>

                  {/* Cột Vai trò */}
                  <td>
                    <Badge variant={roleInfo.badgeVariant}>{roleInfo.label}</Badge>
                  </td>

                  {/* Cột Trạng thái */}
                  <td>
                    {u.status === 'active' ? (
                      <Badge variant="success">Hoạt động</Badge>
                    ) : (
                      <Badge variant="danger">Đã khóa</Badge>
                    )}
                  </td>

                  {/* Cột Đăng nhập */}
                  <td>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                      {u.lastLoginAt || 'Chưa đăng nhập'}
                    </span>
                  </td>

                  {/* Thao tác */}
                  <td>
                    <div className={styles.actions} style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => onViewDetail(u)}
                        title="Xem chi tiết hồ sơ & quyền hạn"
                      >
                        👁️ Chi tiết
                      </button>
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => onEdit(u)}
                        title="Chỉnh sửa thông tin tài khoản"
                      >
                        ✏️ Sửa
                      </button>
                      {u.status === 'active' ? (
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.actionBtnLock}`}
                          onClick={() => onToggleLock(u)}
                          title="Khóa tài khoản"
                        >
                          🔒 Khóa
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.actionBtnUnlock}`}
                          onClick={() => onToggleLock(u)}
                          title="Mở khóa tài khoản"
                        >
                          🔓 Mở khóa
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phân trang */}
      <div className={styles.pagination}>
        <div>
          Hiển thị {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} trên tổng số {total} tài khoản
        </div>
        <div className={styles.pageControls}>
          <button
            type="button"
            className={styles.pageBtn}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            ← Trước
          </button>
          <span>
            Trang <strong>{page}</strong> / {totalPages}
          </span>
          <button
            type="button"
            className={styles.pageBtn}
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Sau →
          </button>
        </div>
      </div>
    </div>
  );
};
